import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { act, at, DIRS, LEVELS, loopsOf, newCareer, newState, rewind, score, settle, simulate, undo, unlockedTo, type Career, type Frame, type Move, type State } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'afterself:career';
const PLATE = ['#f59e0b', '#22d3ee', '#f472b6'];
const GHOST = ['#60a5fa', '#a78bfa', '#34d399', '#fb923c'];

type Screen = 'rooms' | 'play';

export default function createAfterself(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  let c: Career = newCareer();
  let s: State = newState(0);
  let screen: Screen = 'rooms';
  let frames: Frame[] = [];
  let prev: Frame | null = null;
  let anim = 1;
  let rewindFx = 0;
  let clean = true;
  let time = 0;
  let press: { x: number; y: number; swiped: boolean } | null = null;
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
  const solvedN = () => c.solved.filter(Boolean).length;
  const status = () => {
    ctx.onScore(score(c));
    const st = S.status(solvedN(), LEVELS.length);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const refresh = () => {
    frames = simulate(LEVELS[s.level]!, loopsOf(s), s.cur.length);
  };
  const cur = () => frames[frames.length - 1]!;

  const text = (t: CanvasRenderingContext2D, str: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    t.font = font;
    t.fillStyle = col;
    t.textAlign = align;
    t.textBaseline = 'middle';
    t.fillText(str, x, y, max);
  };
  const button = (t: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, off = false) => {
    t.globalAlpha = off ? 0.35 : 1;
    t.fillStyle = col;
    roundRectPath(t, x, y, w, h, 10);
    t.fill();
    t.fillStyle = 'rgba(255,255,255,0.1)';
    roundRectPath(t, x, y, w, h / 2, 10);
    t.fill();
    if (kb && hits.length === focus) {
      t.strokeStyle = '#fff';
      t.lineWidth = 3;
      roundRectPath(t, x, y, w, h, 10);
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };

  const figure = (t: CanvasRenderingContext2D, x: number, y: number, z: number, col: string, alpha: number, me: boolean) => {
    const bob = rm() ? 0 : Math.sin(time * 3 + x) * z * 0.04;
    t.globalAlpha = alpha;
    if (me) {
      const g = t.createRadialGradient(x, y, 0, x, y, z * 0.8);
      g.addColorStop(0, 'rgba(253,224,71,0.35)');
      g.addColorStop(1, 'rgba(253,224,71,0)');
      t.fillStyle = g;
      t.fillRect(x - z, y - z, z * 2, z * 2);
    }
    t.fillStyle = 'rgba(0,0,0,0.3)';
    t.beginPath();
    t.ellipse(x, y + z * 0.32, z * 0.26, z * 0.08, 0, 0, Math.PI * 2);
    t.fill();
    // Cloak.
    t.fillStyle = col;
    t.beginPath();
    t.moveTo(x - z * 0.24, y + z * 0.3 + bob);
    t.quadraticCurveTo(x - z * 0.26, y - z * 0.1 + bob, x, y - z * 0.16 + bob);
    t.quadraticCurveTo(x + z * 0.26, y - z * 0.1 + bob, x + z * 0.24, y + z * 0.3 + bob);
    t.closePath();
    t.fill();
    // Hooded head.
    t.beginPath();
    t.arc(x, y - z * 0.2 + bob, z * 0.15, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = '#0f172a';
    t.beginPath();
    t.arc(x, y - z * 0.18 + bob, z * 0.1, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = me ? '#fde047' : '#e0f2fe';
    t.fillRect(x - z * 0.06, y - z * 0.2 + bob, z * 0.04, z * 0.04);
    t.fillRect(x + z * 0.02, y - z * 0.2 + bob, z * 0.04, z * 0.04);
    t.globalAlpha = 1;
  };

  const renderPlay = (t: CanvasRenderingContext2D) => {
    const lv = LEVELS[s.level]!;
    const rows = lv.map.length;
    const cols = lv.map[0]!.length;
    const z = Math.min(32, Math.floor(344 / cols), Math.floor(380 / rows));
    const ox = Math.round((W - cols * z) / 2);
    const oy = Math.round(110 + (380 - rows * z) / 2);
    const bg = t.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c0a1d');
    bg.addColorStop(1, '#1a1033');
    t.fillStyle = bg;
    t.fillRect(0, 0, W, H);
    // Clock-face rings in the background.
    t.strokeStyle = 'rgba(167,139,250,0.08)';
    t.lineWidth = 2;
    for (let k = 1; k <= 3; k++) {
      t.beginPath();
      t.arc(W / 2, oy + (rows * z) / 2, 80 * k, 0, Math.PI * 2);
      t.stroke();
    }
    const f = cur();
    const e = rm() ? 1 : Math.min(1, anim);
    const ease = 1 - (1 - e) * (1 - e);
    const lerp = (a: { x: number; y: number }, b: { x: number; y: number } | undefined) => (b ? { x: b.x + (a.x - b.x) * ease, y: b.y + (a.y - b.y) * ease } : a);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const ch = at(lv, x, y);
        const px = ox + x * z;
        const py = oy + y * z;
        if (ch === '#') {
          t.fillStyle = '#2e1f5e';
          t.fillRect(px, py, z, z);
          t.fillStyle = '#433187';
          t.fillRect(px, py, z, z * 0.78);
          t.fillStyle = 'rgba(255,255,255,0.06)';
          t.fillRect(px, py, z, 2);
          continue;
        }
        t.fillStyle = (x + y) % 2 ? '#1c1b3a' : '#201f42';
        t.fillRect(px, py, z, z);
        const pl = 'abc'.indexOf(ch);
        const dr = 'ABC'.indexOf(ch);
        if (pl >= 0) {
          const on = f.open[pl];
          t.fillStyle = PLATE[pl]!;
          t.globalAlpha = on ? 1 : 0.55;
          roundRectPath(t, px + z * 0.14, py + z * 0.14, z * 0.72, z * 0.72, z * 0.16);
          t.fill();
          t.globalAlpha = 1;
          t.fillStyle = on ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.3)';
          roundRectPath(t, px + z * 0.26, py + z * 0.26, z * 0.48, z * 0.48, z * 0.1);
          t.fill();
        } else if (dr >= 0) {
          const on = f.open[dr];
          t.fillStyle = PLATE[dr]!;
          if (on) {
            t.globalAlpha = 0.35;
            t.fillRect(px, py, z * 0.12, z);
            t.fillRect(px + z * 0.88, py, z * 0.12, z);
            t.globalAlpha = 1;
          } else {
            t.fillRect(px + 1, py + 1, z - 2, z - 2);
            t.fillStyle = 'rgba(0,0,0,0.3)';
            for (let k = 1; k < 4; k++) t.fillRect(px + (k * z) / 4 - 1, py + 3, 2, z - 6);
          }
        } else if (ch === 'E') {
          const r = z * 0.38;
          for (let k = 0; k < 3; k++) {
            t.strokeStyle = `rgba(253,224,71,${0.8 - k * 0.22})`;
            t.lineWidth = 2;
            t.beginPath();
            t.arc(px + z / 2, py + z / 2, r * (1 - k * 0.28), time * (2 + k) + k, time * (2 + k) + k + Math.PI * 1.4);
            t.stroke();
          }
        } else if (ch === 'S') {
          t.strokeStyle = 'rgba(167,139,250,0.4)';
          t.lineWidth = 1.5;
          t.beginPath();
          t.arc(px + z / 2, py + z / 2, z * 0.32, 0, Math.PI * 2);
          t.stroke();
        }
      }
    // Crates.
    f.crates.forEach((cr, i) => {
      const p = lerp(cr, prev?.crates[i]);
      const px = ox + p.x * z;
      const py = oy + p.y * z;
      t.fillStyle = '#92400e';
      t.fillRect(px + z * 0.1, py + z * 0.1, z * 0.8, z * 0.8);
      t.strokeStyle = '#d97706';
      t.lineWidth = 2;
      t.strokeRect(px + z * 0.16, py + z * 0.16, z * 0.68, z * 0.68);
      t.beginPath();
      t.moveTo(px + z * 0.16, py + z * 0.16);
      t.lineTo(px + z * 0.84, py + z * 0.84);
      t.stroke();
    });
    // Past selves, with an arrow for their next move.
    const n = f.bodies.length;
    f.bodies.forEach((b, i) => {
      const me = i === n - 1;
      const p = lerp(b, prev?.bodies[i]);
      const cx = ox + p.x * z + z / 2;
      const cy = oy + p.y * z + z / 2;
      if (!me) {
        const nm = s.past[i]![s.cur.length] ?? 'W';
        if (nm !== 'W') {
          const [dx, dy] = DIRS[nm];
          t.fillStyle = GHOST[i % GHOST.length]!;
          t.globalAlpha = 0.6;
          t.beginPath();
          const ax = cx + dx * z * 0.48;
          const ay = cy + dy * z * 0.48;
          t.moveTo(ax + dx * z * 0.14, ay + dy * z * 0.14);
          t.lineTo(ax - dy * z * 0.1, ay + dx * z * 0.1);
          t.lineTo(ax + dy * z * 0.1, ay - dx * z * 0.1);
          t.fill();
          t.globalAlpha = 1;
        }
      }
      figure(t, cx, cy, z, me ? '#fbbf24' : GHOST[i % GHOST.length]!, me ? 1 : 0.6, me);
    });
    if (rewindFx > 0) {
      t.strokeStyle = `rgba(196,181,253,${rewindFx})`;
      t.lineWidth = 6;
      t.beginPath();
      t.arc(W / 2, oy + (rows * z) / 2, (1 - rewindFx) * 400, 0, Math.PI * 2);
      t.stroke();
      t.fillStyle = `rgba(196,181,253,${rewindFx * 0.2})`;
      t.fillRect(0, 0, W, H);
    }
    // HUD.
    text(t, `${S.room(s.level + 1)} · ${S.rooms[s.level]}`, 14, 22, '900 15px system-ui, sans-serif', '#e9d5ff', 'left', 260);
    button(t, W - 82, 8, 34, 30, S.restart, '#3b2f6b', () => startRoom(s.level));
    button(t, W - 44, 8, 34, 30, S.rooms_, '#3b2f6b', () => {
      screen = 'rooms';
      focus = 0;
    });
    // Selves and the turn timeline.
    for (let k = 0; k < lv.loops; k++) {
      t.fillStyle = k < s.past.length ? GHOST[k % GHOST.length]! : k === s.past.length ? '#fbbf24' : 'rgba(255,255,255,0.12)';
      t.beginPath();
      t.arc(20 + k * 18, 56, 6, 0, Math.PI * 2);
      t.fill();
    }
    text(t, S.self(s.past.length + 1, lv.loops), 20 + lv.loops * 18, 56, '800 11px system-ui, sans-serif', '#c4b5fd');
    const tw = W - 28;
    const step = tw / lv.turns;
    for (let k = 0; k < lv.turns; k++) {
      t.fillStyle = k < s.cur.length ? '#fbbf24' : 'rgba(255,255,255,0.12)';
      roundRectPath(t, 14 + k * step + 1, 76, step - 2, 10, 3);
      t.fill();
    }
    text(t, S.turn(s.cur.length, lv.turns), W - 14, 56, '800 11px system-ui, sans-serif', '#fde68a', 'right');
    if (s.level < 2 && !s.over) {
      text(t, S.hint, W / 2, 506, '700 10px system-ui, sans-serif', '#cbd5e1', 'center', W - 16);
      text(t, S.hint2, W / 2, 522, '700 10px system-ui, sans-serif', '#cbd5e1', 'center', W - 16);
    }
    const busy = !!s.over;
    const bw = (W - 40) / 3;
    button(t, 14, 548, bw, 44, S.undo, '#4c1d95', doUndo, !s.cur.length && !s.past.length);
    button(t, 20 + bw, 548, bw, 44, S.wait, '#334155', () => move('W'), busy);
    button(t, 26 + bw * 2, 548, bw, 44, S.rewind, '#6d28d9', doRewind, busy || s.past.length + 1 >= lv.loops);
    if (s.over) renderOver(t);
  };

  const renderOver = (t: CanvasRenderingContext2D) => {
    hits = [];
    t.fillStyle = 'rgba(12,10,29,0.86)';
    t.fillRect(0, 150, W, 300);
    if (s.over === 'won') {
      text(t, S.solved, W / 2, 210, '900 28px Georgia, serif', '#fde68a', 'center');
      if (clean) text(t, S.clean, W / 2, 246, '800 14px system-ui, sans-serif', '#c4b5fd', 'center');
      if (s.level + 1 < LEVELS.length) button(t, 70, 280, W - 140, 46, S.next, '#6d28d9', () => startRoom(s.level + 1));
      button(t, 70, 340, W - 140, 40, S.rooms_ + ' ' + S.title, '#334155', () => {
        screen = 'rooms';
        focus = 0;
      });
    } else {
      text(t, S.lost, W / 2, 210, '900 26px Georgia, serif', '#fca5a5', 'center');
      text(t, S.lostHint, W / 2, 244, '700 12px system-ui, sans-serif', '#cbd5e1', 'center');
      button(t, 70, 280, W - 140, 44, S.undo, '#4c1d95', doUndo);
      button(t, 70, 336, W - 140, 44, S.again, '#334155', () => startRoom(s.level));
    }
  };

  const renderRooms = (t: CanvasRenderingContext2D) => {
    const bg = t.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c0a1d');
    bg.addColorStop(1, '#2e1065');
    t.fillStyle = bg;
    t.fillRect(0, 0, W, H);
    // Hourglass emblem.
    t.strokeStyle = '#a78bfa';
    t.lineWidth = 2;
    t.beginPath();
    t.moveTo(W / 2 - 14, 18);
    t.lineTo(W / 2 + 14, 18);
    t.lineTo(W / 2 - 14, 58);
    t.lineTo(W / 2 + 14, 58);
    t.closePath();
    t.stroke();
    t.fillStyle = '#fbbf24';
    const sand = (time * 0.2) % 1;
    t.beginPath();
    t.moveTo(W / 2 - 10 * (1 - sand), 22 + sand * 14);
    t.lineTo(W / 2 + 10 * (1 - sand), 22 + sand * 14);
    t.lineTo(W / 2, 38);
    t.fill();
    text(t, S.title, W / 2, 84, '900 28px system-ui, sans-serif', '#e9d5ff', 'center');
    text(t, S.subtitle, W / 2, 110, '700 12px system-ui, sans-serif', '#a78bfa', 'center');
    const open = unlockedTo(c);
    LEVELS.forEach((lv, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 16 + col * 112;
      const y = 136 + row * 104;
      const can = i <= open;
      t.fillStyle = c.solved[i] ? 'rgba(251,191,36,0.16)' : can ? 'rgba(167,139,250,0.14)' : 'rgba(255,255,255,0.04)';
      roundRectPath(t, x, y, 104, 94, 12);
      t.fill();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#fff';
        t.lineWidth = 2.5;
        t.stroke();
      }
      text(t, can ? String(i + 1) : '🔒', x + 52, y + 28, '900 22px system-ui, sans-serif', can ? '#fff' : '#475569', 'center');
      text(t, S.rooms[i]!, x + 52, y + 56, '700 10px system-ui, sans-serif', can ? '#ddd6fe' : '#475569', 'center', 96);
      for (let k = 0; k < lv.loops; k++) {
        t.fillStyle = can ? GHOST[k % GHOST.length]! : '#334155';
        t.beginPath();
        t.arc(x + 52 + (k - (lv.loops - 1) / 2) * 12, y + 76, 4, 0, Math.PI * 2);
        t.fill();
      }
      if (c.solved[i]) text(t, c.clean[i] ? '✦' : '✓', x + 92, y + 14, '900 13px system-ui, sans-serif', '#fbbf24', 'center');
      hits.push({ x, y, w: 104, h: 94, off: !can, on: () => startRoom(i) });
    });
    if (solvedN() > 0) button(t, 120, H - 44, W - 240, 32, S.finish, '#475569', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'rooms') renderRooms(t);
    else renderPlay(t);
  };

  const startRoom = (i: number) => {
    s = newState(i);
    clean = true;
    prev = null;
    refresh();
    screen = 'play';
    focus = -1; // arrows move you, so no focus ring until a menu shows
  };
  const move = (m: Move) => {
    if (s.over) return;
    const before = cur();
    const ev = act(s, m);
    refresh();
    prev = ev === 'rewind' || ev === 'lost' ? null : before;
    anim = 0;
    if (ev === 'bump') beep(snd(), 120, 50, 'square', 0.04);
    else if (ev === 'move') beep(snd(), m === 'W' ? 300 : 420 + s.cur.length * 12, 30, 'triangle', 0.03);
    if (ev === 'won' || ev === 'lost') focus = 0;
    if (ev === 'rewind') rewound();
    else if (ev === 'won') {
      settle(c, s, clean);
      save();
      haptic(ctx.settings.vibration, [20, 40, 20]);
      for (let k = 0; k < 4; k++) beep(snd(), 440 * 2 ** (k / 4), 160, 'sine', 0.05);
    } else if (ev === 'lost') beep(snd(), 110, 400, 'sine', 0.05);
  };
  const rewound = () => {
    rewindFx = 1;
    prev = null;
    for (let k = 0; k < 6; k++) beep(snd(), 900 - k * 110, 50, 'sine', 0.03);
  };
  const doRewind = () => {
    const ev = rewind(s);
    refresh();
    if (ev === 'lost') focus = 0;
    if (ev === 'rewind') rewound();
  };
  const doUndo = () => {
    if (!s.cur.length && !s.past.length && !s.over) return;
    undo(s);
    focus = -1;
    clean = false;
    prev = null;
    refresh();
    beep(snd(), 260, 40, 'sine', 0.03);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(KEY, c);
    ctx.onShareText?.(S.share(solvedN(), c.clean.filter(Boolean).length));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const update = (dt: number) => {
    time += dt;
    anim += dt / 0.13;
    rewindFx = Math.max(0, rewindFx - dt * 1.4);
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      const saved = readJSON<Career | null>(KEY, null);
      if (saved && Array.isArray(saved.solved)) {
        c = newCareer();
        saved.solved.forEach((v, i) => i < LEVELS.length && (c.solved[i] = !!v));
        (saved.clean ?? []).forEach((v, i) => i < LEVELS.length && (c.clean[i] = !!v));
      }
    }
    restored = true;
    s = newState(0);
    refresh();
    screen = 'rooms';
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __after: () => ({ c, s }) });

  const hitAt = (x: number, y: number) => {
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i]!;
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      press = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') press = { x: a.x, y: a.y, swiped: false };
        else if (a.phase === 'up') {
          if (press && !press.swiped) {
            const h = hitAt(press.x, press.y);
            if (h && h === hitAt(a.x, a.y) && !h.off) h.on();
          }
          press = null;
        }
        return;
      }
      const playing = screen === 'play' && !s.over;
      if (a.type === 'direction' && a.pressed && press) {
        press.swiped = true;
        if (playing) move(({ up: 'U', down: 'D', left: 'L', right: 'R' } as const)[a.dir]);
        return;
      }
      kb = true;
      if (playing) {
        if (a.type === 'direction' && a.pressed) move(({ up: 'U', down: 'D', left: 'L', right: 'R' } as const)[a.dir]);
        else if (a.type === 'primary') move('W');
        else if ((a.type === 'digit' && a.value === 0) || (a.type === 'key' && a.key === 'q')) doUndo();
        else if (a.type === 'key' && a.key === 'e') doRewind();
        return;
      }
      if (screen === 'play' && ((a.type === 'digit' && a.value === 0) || (a.type === 'key' && a.key === 'q'))) return doUndo();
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
