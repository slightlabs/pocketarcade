import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { canRun, finished, FLIGHT_COUNT, flightAt, gateOpen, moveBoat, runPaddle, starsFor, type Flight, type State } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'lockflight:career';
const Y0 = 180;
const END_W = 56;

type Screen = 'menu' | 'play';

export default function createLockflight(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const stars: number[] = new Array(FLIGHT_COUNT).fill(0);
  let screen: Screen = 'menu';
  let k = 0;
  let fl: Flight = flightAt(0);
  let history: State[] = [];
  let shown: number[] = [];
  let sel = 0;
  let solved = false;
  let solvedT = 0;
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let restored = false;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const total = () => stars.reduce((a, b) => a + b, 0);
  const done = () => stars.filter((s) => s > 0).length;
  const unlocked = () => {
    const i = stars.findIndex((s) => s === 0);
    return i < 0 ? FLIGHT_COUNT - 1 : i;
  };
  const st = () => history[history.length - 1]!;
  const save = () => {
    if (!ended) writeJSON(KEY, { stars });
  };
  const status = () => {
    ctx.onScore(total() * 100);
    const s = S.status(total(), done());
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
    t.globalAlpha = off ? 0.3 : 1;
    t.fillStyle = col;
    roundRectPath(t, x, y, w, h, 10);
    t.fill();
    if (kb && hits.length === focus) {
      t.strokeStyle = '#fff';
      t.lineWidth = 3;
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, '800 13px system-ui, sans-serif', '#fff', 'center', w - 4);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };

  /** Geometry of each section: left edge, width, the higher and lower water levels. */
  const geo = () => {
    const n = fl.sections.length;
    const inner = Math.min(64, (W - 16 - END_W * 2) / (n - 2));
    const x0 = (W - (END_W * 2 + inner * (n - 2))) / 2;
    // Taller steps when there are few locks.
    const locks = fl.sections.filter((q) => q.kind === 'lock').length;
    const step = Math.min(52, 240 / Math.max(1, locks));
    let level = Y0;
    return fl.sections.map((sec, i) => {
      const x = i === 0 ? x0 : x0 + END_W + (i - 1) * inner;
      const w = i === 0 || i === n - 1 ? END_W : inner;
      const hi = level;
      if (sec.kind === 'lock') level += step;
      return { x, w, hi, lo: level };
    });
  };
  /** Water surface of a section, eased towards where the water is now. */
  const surface = (i: number, g: ReturnType<typeof geo>[number]) => {
    const sec = fl.sections[i]!;
    const v = shown[i] ?? 0;
    if (sec.kind === 'lock') return g.lo - v * (g.lo - g.hi);
    if (sec.kind === 'pound') return g.hi + (sec.brim - v) * 7;
    return g.hi;
  };

  const drawBoat = (t: CanvasRenderingContext2D, x: number, y: number, up: boolean, chosen: boolean) => {
    const col = up ? '#b91c1c' : '#15803d';
    t.fillStyle = '#1f2937';
    t.beginPath();
    t.moveTo(x - 17, y - 5);
    t.lineTo(x + 15, y - 5);
    t.lineTo(x + 19, y - 1);
    t.lineTo(x + 15, y + 3);
    t.lineTo(x - 17, y + 3);
    t.fill();
    t.fillStyle = col;
    t.fillRect(x - 15, y - 12, 26, 7);
    t.fillStyle = '#fde68a';
    for (let w = 0; w < 4; w++) t.fillRect(x - 12 + w * 6, y - 10, 3, 3);
    t.fillStyle = '#fbbf24';
    t.fillRect(x - 14, y - 6, 28, 1.5);
    text(t, up ? '▲' : '▼', x, y - 20, '900 10px system-ui, sans-serif', col, 'center');
    if (chosen) {
      t.strokeStyle = '#fff';
      t.lineWidth = 2;
      t.setLineDash([3, 3]);
      t.strokeRect(x - 22, y - 28, 44, 34);
      t.setLineDash([]);
    }
  };

  /** Where each boat sits, spread out when several share a pound. */
  const boatSpots = () => {
    const g = geo();
    const s = st();
    const count = new Map<number, number>();
    return s.boats.map((b) => {
      const idx = count.get(b.at) ?? 0;
      count.set(b.at, idx + 1);
      const many = s.boats.filter((o) => o.at === b.at).length;
      const gg = g[b.at]!;
      const x = gg.x + gg.w / 2 + (many > 1 ? (idx - (many - 1) / 2) * Math.min(28, gg.w / many) : 0);
      const bob = rm() ? 0 : Math.sin(time * 2 + idx) * 1.2;
      return { x, y: surface(b.at, gg) + bob };
    });
  };

  const renderPlay = (t: CanvasRenderingContext2D) => {
    const sky = t.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#7dd3fc');
    sky.addColorStop(0.5, '#e0f2fe');
    sky.addColorStop(1, '#bbf7d0');
    t.fillStyle = sky;
    t.fillRect(0, 0, W, H);
    // Hills behind.
    t.fillStyle = '#86efac';
    t.beginPath();
    t.moveTo(0, 170);
    t.quadraticCurveTo(120, 110, 240, 160);
    t.quadraticCurveTo(300, 180, W, 150);
    t.lineTo(W, H);
    t.lineTo(0, H);
    t.fill();
    const g = geo();
    const s = st();
    // Ground: a staircase falling to the right.
    t.fillStyle = '#65a30d';
    t.beginPath();
    t.moveTo(0, g[0]!.hi + 6);
    g.forEach((q) => {
      t.lineTo(q.x, q.hi + 6);
      t.lineTo(q.x + q.w, q.hi + 6);
    });
    t.lineTo(W, g[g.length - 1]!.lo + 6);
    t.lineTo(W, H);
    t.lineTo(0, H);
    t.fill();
    // Channel and water.
    g.forEach((q, i) => {
      const sec = fl.sections[i]!;
      const floor = sec.kind === 'lock' ? q.lo + 12 : q.hi + 26;
      const top = q.hi - 10;
      t.fillStyle = '#78350f';
      t.fillRect(q.x, top, q.w, floor - top + 6);
      t.fillStyle = '#a16207';
      for (let yy = top; yy < floor; yy += 8) for (let xx = q.x + ((yy / 8) % 2) * 6; xx < q.x + q.w; xx += 12) t.fillRect(xx, yy, 10, 6);
      t.fillStyle = '#1c1917';
      t.fillRect(q.x + 3, top + 2, q.w - 6, floor - top);
      const y = surface(i, q);
      const wg = t.createLinearGradient(0, y, 0, floor);
      wg.addColorStop(0, '#38bdf8');
      wg.addColorStop(1, '#0c4a6e');
      t.fillStyle = wg;
      t.fillRect(q.x + 3, y, q.w - 6, floor - y + 2);
      if (!rm()) {
        t.strokeStyle = 'rgba(255,255,255,0.45)';
        t.lineWidth = 1;
        t.beginPath();
        t.moveTo(q.x + 5, y + 1);
        for (let xx = q.x + 5; xx < q.x + q.w - 5; xx += 6) t.lineTo(xx, y + 1 + Math.sin(time * 3 + xx * 0.3));
        t.stroke();
      }
      if (sec.kind === 'pound') text(t, `${s.water[i]}/${sec.brim}`, q.x + q.w / 2, top - 10, '800 10px system-ui, sans-serif', '#14532d', 'center');
    });
    // Gates, and paddles under them.
    for (let a = 0; a < fl.sections.length - 1; a++) {
      const q = g[a + 1]!;
      const x = q.x;
      const open = gateOpen(fl, s, a);
      const top = g[a]!.hi - 14;
      const bottom = Math.max(g[a]!.lo, q.lo) + 12;
      t.strokeStyle = open ? '#22c55e' : '#3f2a14';
      t.lineWidth = open ? 2 : 5;
      t.beginPath();
      if (open) {
        t.moveTo(x - 6, top);
        t.lineTo(x - 6, top + 10);
        t.moveTo(x + 6, top);
        t.lineTo(x + 6, top + 10);
      } else {
        t.moveTo(x, top);
        t.lineTo(x, bottom);
      }
      t.stroke();
      // Balance beam.
      t.strokeStyle = '#1f2937';
      t.lineWidth = 4;
      t.beginPath();
      t.moveTo(x, top);
      t.lineTo(x + (open ? -20 : -26), top - (open ? 10 : 2));
      t.stroke();
      const can = canRun(fl, s, a) && !solved;
      const by = bottom + 24;
      t.globalAlpha = can ? 1 : 0.3;
      t.fillStyle = '#0369a1';
      t.beginPath();
      t.arc(x, by, 14, 0, Math.PI * 2);
      t.fill();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#fff';
        t.lineWidth = 2;
        t.stroke();
      }
      text(t, '💧', x, by + 1, '13px system-ui, sans-serif', '#fff', 'center');
      t.globalAlpha = 1;
      text(t, String(a + 1), x, by + 22, '800 9px system-ui, sans-serif', '#14532d', 'center');
      const gate = a;
      hits.push({ x: x - 16, y: by - 16, w: 32, h: 32, off: !can, on: () => paddle(gate) });
    }
    // Boats, and arrows for the chosen one.
    const spots = boatSpots();
    s.boats.forEach((b, i) => {
      const p = spots[i]!;
      drawBoat(t, p.x, p.y, b.to === 0, i === sel && !solved);
      hits.push({ x: p.x - 22, y: p.y - 28, w: 44, h: 34, on: () => (sel = i) });
    });
    const p = spots[sel];
    if (p && !solved) {
      const up = moveBoat(fl, s, sel, -1);
      const down = moveBoat(fl, s, sel, 1);
      const ax = Math.max(6, Math.min(W - 98, p.x - 46));
      button(t, ax, p.y - 64, 44, 30, '◀ ▲', '#b91c1c', () => move(-1), !up);
      button(t, ax + 48, p.y - 64, 44, 30, '▼ ▶', '#15803d', () => move(1), !down);
    }
    // Header.
    t.fillStyle = 'rgba(255,255,255,0.75)';
    roundRectPath(t, 6, 6, W - 12, 58, 12);
    t.fill();
    text(t, S.flight(k + 1), 16, 22, '900 17px Georgia, serif', '#0c4a6e');
    text(t, S.water(s.used, fl.par), 16, 46, '800 12px system-ui, sans-serif', s.used > fl.par ? '#b91c1c' : '#0c4a6e');
    if (s.spilt) text(t, S.spilt(s.spilt), 200, 46, '800 11px system-ui, sans-serif', '#b45309');
    for (let q = 0; q < 3; q++) text(t, '★', 220 + q * 15, 22, '900 13px system-ui, sans-serif', q < stars[k]! ? '#ca8a04' : 'rgba(0,0,0,0.15)', 'center');
    button(t, W - 52, 12, 40, 30, '☰', '#0c4a6e', toMenu);
    const msg = k < S.intro.length ? S.intro[k]! : history.length === 1 ? S.hint : '';
    if (msg && !solved) {
      t.font = '700 11px system-ui, sans-serif';
      wrap(t, msg, W / 2, H - 128, W - 30, 15, '#14532d');
    }
    const by = H - 62;
    const bw = (W - 30) / 2;
    button(t, 10, by, bw, 48, S.undo, '#334155', undo, history.length < 2 || solved);
    button(t, 20 + bw, by, bw, 48, S.restart, '#475569', restart, history.length < 2 || solved);
    if (solved) renderSolved(t);
  };
  const wrap = (t: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, lh: number, col: string) => {
    let line = '';
    let yy = y;
    for (const w of s.split(' ')) {
      const test = line ? `${line} ${w}` : w;
      if (t.measureText(test).width > maxW && line) {
        text(t, line, x, yy, t.font, col, 'center');
        line = w;
        yy += lh;
      } else line = test;
    }
    if (line) text(t, line, x, yy, t.font, col, 'center');
  };

  const renderSolved = (t: CanvasRenderingContext2D) => {
    if (time - solvedT < 0.9 && !rm()) return;
    hits = [];
    t.fillStyle = 'rgba(12,74,110,0.9)';
    roundRectPath(t, 24, H - 280, W - 48, 260, 18);
    t.fill();
    text(t, S.solved, W / 2, H - 246, '900 21px Georgia, serif', '#fef9c3', 'center', W - 60);
    const s = st();
    const got = starsFor(s.used, fl.par);
    for (let q = 0; q < 3; q++) text(t, '★', W / 2 + (q - 1) * 44, H - 200, '900 34px system-ui, sans-serif', q < got ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    text(t, S.used(s.used, fl.par), W / 2, H - 162, '800 13px system-ui, sans-serif', '#e0f2fe', 'center');
    if (k + 1 < FLIGHT_COUNT) button(t, 60, H - 142, W - 120, 46, S.next, '#16a34a', () => open(k + 1));
    button(t, 60, H - 86, W - 120, 40, S.flights, '#334155', toMenu);
  };

  const renderMenu = (t: CanvasRenderingContext2D) => {
    const sky = t.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0c4a6e');
    sky.addColorStop(1, '#14532d');
    t.fillStyle = sky;
    t.fillRect(0, 0, W, H);
    // A little staircase with a boat climbing it.
    for (let i = 0; i < 5; i++) {
      t.fillStyle = '#a16207';
      t.fillRect(40 + i * 56, 40 + i * 16, 56, 120 - i * 16);
      t.fillStyle = '#38bdf8';
      t.fillRect(44 + i * 56, 48 + i * 16, 48, 10);
    }
    const bx = rm() ? 180 : 60 + ((time * 30) % 260);
    const step = Math.min(4, Math.floor((bx - 40) / 56));
    drawBoat(t, bx, 48 + step * 16, false, false);
    text(t, S.title, W / 2, 190, '900 28px Georgia, serif', '#fef9c3', 'center');
    text(t, S.subtitle, W / 2, 214, '700 12px system-ui, sans-serif', '#bae6fd', 'center');
    text(t, `★ ${total()} / ${FLIGHT_COUNT * 3}`, W / 2, 234, '800 13px system-ui, sans-serif', '#facc15', 'center');
    const open_ = unlocked();
    for (let i = 0; i < FLIGHT_COUNT; i++) {
      const x = 14 + (i % 4) * 84;
      const y = 252 + Math.floor(i / 4) * 66;
      const can = i <= open_;
      t.fillStyle = can ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.04)';
      roundRectPath(t, x, y, 78, 58, 10);
      t.fill();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#facc15';
        t.lineWidth = 3;
        t.stroke();
      }
      if (can) {
        text(t, String(i + 1), x + 39, y + 20, '900 17px system-ui, sans-serif', '#fff', 'center');
        for (let q = 0; q < 3; q++) text(t, '★', x + 27 + q * 12, y + 42, '900 11px system-ui, sans-serif', q < stars[i]! ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
      } else text(t, '🔒', x + 39, y + 30, '14px system-ui, sans-serif', '#94a3b8', 'center');
      hits.push({ x, y, w: 78, h: 58, off: !can, on: () => open(i) });
    }
    if (total() > 0) button(t, 120, H - 44, W - 240, 32, S.finish, '#334155', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'menu') renderMenu(t);
    else renderPlay(t);
  };

  const push = (s: State) => {
    history.push(s);
    if (!solved && finished(s)) {
      solved = true;
      solvedT = time;
      stars[k] = Math.max(stars[k]!, starsFor(s.used, fl.par));
      save();
      focus = 0;
      haptic(ctx.settings.vibration, [20, 40, 20]);
      for (let q = 0; q < 5; q++) beep(snd(), 392 * 2 ** (q / 5), 170, 'sine', 0.05);
    }
  };
  const paddle = (a: number) => {
    if (solved) return;
    const r = runPaddle(fl, st(), a);
    if (!r) return;
    if (r.spilt > st().spilt) beep(snd(), 140, 200, 'sawtooth', 0.03);
    else beep(snd(), 220, 260, 'triangle', 0.04);
    push(r);
  };
  const move = (dir: -1 | 1) => {
    if (solved) return;
    const r = moveBoat(fl, st(), sel, dir);
    if (!r) {
      beep(snd(), 150, 60, 'square', 0.02);
      return;
    }
    beep(snd(), 330, 60, 'sine', 0.04);
    push(r);
  };
  const undo = () => {
    if (history.length > 1 && !solved) history.pop();
  };
  const restart = () => {
    if (!solved) history = [history[0]!];
  };
  const open = (i: number) => {
    k = i;
    fl = flightAt(i);
    history = [fl.start];
    shown = [...fl.start.water];
    sel = 0;
    solved = false;
    screen = 'play';
    focus = -1;
  };
  const toMenu = () => {
    screen = 'menu';
    focus = unlocked();
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(KEY, { stars });
    ctx.onShareText?.(S.share(total(), done()));
    loop.stop();
    render();
    ctx.onGameOver(total() * 100);
  };
  const update = (dt: number) => {
    time += dt;
    if (screen === 'play') {
      const w = st().water;
      shown = w.map((v, i) => (rm() ? v : (shown[i] ?? v) + (v - (shown[i] ?? v)) * Math.min(1, dt * 5)));
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < FLIGHT_COUNT && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    restored = true;
    screen = 'menu';
    ended = false;
    lastStatus = '';
    focus = unlocked();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __lockflight: () => ({ stars, open, paddle, move, select: (i: number) => (sel = i), get s() { return st(); } }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const playing = screen === 'play' && !solved;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase !== 'down') return;
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i]!;
          if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
            if (!h.off) h.on();
            return;
          }
        }
        return;
      }
      kb = true;
      if (playing) {
        if (a.type === 'direction' && a.pressed) {
          if (a.dir === 'left') move(-1);
          else if (a.dir === 'right') move(1);
          else sel = (sel + (a.dir === 'up' ? st().boats.length - 1 : 1)) % st().boats.length;
        } else if (a.type === 'digit') {
          if (a.value === 0) undo();
          else paddle(a.value - 1);
        } else if (a.type === 'key') toMenu();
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
