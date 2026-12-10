import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { allowed, applyChange, CHAPTER_SIZE, distances, PEAL_COUNT, pealAt, rounds, same, starsFor, tipFrom, type Peal } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'belfry:career';
const BG = '#1a1426';
/** A colour per bell for the lines in the chart. */
const LINE = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#14b8a6', '#ec4899'];
/** Bell notes, treble highest: a major scale down from C6. */
const NOTE = [1047, 988, 880, 784, 698, 659, 587, 523];

type Screen = 'menu' | 'play';

export default function createBelfry(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const stars: number[] = new Array(PEAL_COUNT).fill(0);
  const peals: Peal[] = Array.from({ length: PEAL_COUNT }, (_, k) => pealAt(k));
  let screen: Screen = 'menu';
  let k = 0;
  let p: Peal = peals[0]!;
  let rows: number[][] = [];
  let pick: boolean[] = [];
  let gap = 0;
  let tips = 0;
  let dist: Map<string, number> | null = null;
  let solved = false;
  let solvedT = 0;
  let flash = '';
  let flashT = -10;
  /** Strikes still to sound: bell and the time it swings. */
  let strikes: { bell: number; at: number }[] = [];
  const swingAt: number[] = new Array(9).fill(-10);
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
    return i < 0 ? PEAL_COUNT - 1 : i;
  };
  const row = () => rows[rows.length - 1]!;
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
    t.globalAlpha = off ? 0.35 : 1;
    t.fillStyle = col;
    roundRectPath(t, x, y, w, h, 10);
    t.fill();
    if (kb && hits.length === focus) {
      t.strokeStyle = '#fff';
      t.lineWidth = 3;
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, '800 14px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };
  const colX = (i: number) => {
    const w = Math.min(40, (W - 40) / p.bells);
    return W / 2 + (i - (p.bells - 1) / 2) * w;
  };
  const cellW = () => Math.min(40, (W - 40) / p.bells);

  /** A bell in the tower, swinging when it strikes. */
  const drawBell = (t: CanvasRenderingContext2D, x: number, y: number, size: number, bell: number) => {
    const since = time - swingAt[bell]!;
    const swing = rm() || since > 0.6 ? 0 : Math.sin(since * Math.PI * 3.3) * (0.6 - since) * 1.2;
    t.save();
    t.translate(x, y);
    t.rotate(swing);
    t.fillStyle = '#7c5a12';
    t.fillRect(-size * 0.5, -size * 0.18, size, size * 0.12);
    const g = t.createLinearGradient(-size / 2, 0, size / 2, 0);
    g.addColorStop(0, '#a16207');
    g.addColorStop(0.45, '#fde68a');
    g.addColorStop(1, '#854d0e');
    t.fillStyle = g;
    t.beginPath();
    t.moveTo(-size * 0.22, 0);
    t.quadraticCurveTo(-size * 0.28, size * 0.55, -size * 0.45, size * 0.8);
    t.lineTo(size * 0.45, size * 0.8);
    t.quadraticCurveTo(size * 0.28, size * 0.55, size * 0.22, 0);
    t.closePath();
    t.fill();
    t.fillStyle = '#422006';
    t.beginPath();
    t.arc(0, size * 0.85, size * 0.08, 0, Math.PI * 2);
    t.fill();
    t.restore();
    text(t, String(bell), x, y + size * 1.05, '900 11px system-ui, sans-serif', LINE[bell - 1]!, 'center');
  };

  const renderPlay = (t: CanvasRenderingContext2D) => {
    t.fillStyle = BG;
    t.fillRect(0, 0, W, H);
    // Tower window and beams.
    t.fillStyle = '#2a2140';
    t.beginPath();
    t.moveTo(20, 150);
    t.lineTo(20, 90);
    t.arc(W / 2, 90, W / 2 - 20, Math.PI, 0);
    t.lineTo(W - 20, 150);
    t.fill();
    t.fillStyle = '#4a3726';
    t.fillRect(20, 84, W - 40, 6);
    const size = Math.min(34, cellW() * 0.85);
    for (let b = 1; b <= p.bells; b++) drawBell(t, colX(row().indexOf(b)), 92, size, b);
    text(t, S.pealName(S.names[p.name]!, p.bells), 12, 18, '900 17px Georgia, serif', '#fde68a', 'left', 240);
    text(t, S.changes(rows.length - 1, p.par), 12, 40, '800 12px system-ui, sans-serif', '#e9d5ff');
    for (let q = 0; q < 3; q++) text(t, '★', 250 + q * 15, 40, '900 13px system-ui, sans-serif', q < stars[k]! ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    button(t, W - 48, 6, 40, 30, '☰', 'rgba(0,0,0,0.35)', toMenu);
    text(t, S.rules[p.rule]!, W / 2, 62, '700 10px system-ui, sans-serif', '#c4b5fd', 'center', W - 20);
    // Target.
    const cw = cellW();
    text(t, S.ringTo, 14, 168, '800 10px system-ui, sans-serif', '#a78bfa');
    p.target.forEach((b, i) => {
      t.fillStyle = 'rgba(250,204,21,0.15)';
      roundRectPath(t, colX(i) - cw / 2 + 3, 178, cw - 6, 24, 6);
      t.fill();
      text(t, String(b), colX(i), 190, '900 14px ui-monospace, monospace', '#fde047', 'center');
    });
    // The chart of rows rung so far, with a line through each bell's path.
    const top = 216;
    const rh = 22;
    const show = Math.min(rows.length - 1, 10);
    const first = rows.length - 1 - show;
    for (let b = 1; b <= p.bells; b++) {
      if (b !== 1 && b !== p.bells) continue;
      t.strokeStyle = LINE[b - 1]!;
      t.globalAlpha = 0.65;
      t.lineWidth = 2.5;
      t.beginPath();
      for (let r = first; r < rows.length - 1; r++) {
        const x = colX(rows[r]!.indexOf(b));
        const y = top + (r - first) * rh;
        if (r === first) t.moveTo(x, y);
        else t.lineTo(x, y);
      }
      t.lineTo(colX(row().indexOf(b)), top + show * rh + 22);
      t.stroke();
      t.globalAlpha = 1;
    }
    for (let r = first; r < rows.length - 1; r++) {
      rows[r]!.forEach((b, i) => text(t, String(b), colX(i), top + (r - first) * rh, '700 13px ui-monospace, monospace', b === 1 || b === p.bells ? '#fff' : '#8b7fa8', 'center'));
    }
    // The current row: bells in boxes, with swap marks between neighbours.
    const cy = top + show * rh + 22;
    const r0 = row();
    r0.forEach((b, i) => {
      t.fillStyle = same(r0, p.target) ? '#166534' : '#3b2f5c';
      roundRectPath(t, colX(i) - cw / 2 + 2, cy - 18, cw - 4, 36, 8);
      t.fill();
      text(t, String(b), colX(i), cy, '900 18px ui-monospace, monospace', LINE[b - 1]!, 'center');
    });
    if (!solved) {
      for (let i = 0; i < p.bells - 1; i++) {
        const x = (colX(i) + colX(i + 1)) / 2;
        const on = pick[i];
        t.fillStyle = on ? '#facc15' : 'rgba(255,255,255,0.12)';
        t.beginPath();
        t.arc(x, cy + 32, 11, 0, Math.PI * 2);
        t.fill();
        if (kb && gap === i) {
          t.strokeStyle = '#38bdf8';
          t.lineWidth = 2.5;
          t.stroke();
        }
        text(t, '⇄', x, cy + 33, '900 13px system-ui, sans-serif', on ? '#1a1426' : '#c4b5fd', 'center');
        if (on) {
          t.strokeStyle = '#facc15';
          t.lineWidth = 2;
          t.beginPath();
          t.moveTo(colX(i), cy - 20);
          t.quadraticCurveTo(x, cy - 34, colX(i + 1), cy - 20);
          t.stroke();
        }
      }
    }
    if (time - flashT < 1.6) text(t, flash, W / 2, H - 92, '800 12px system-ui, sans-serif', '#fca5a5', 'center', W - 20);
    else if (k < 2 && rows.length === 1) text(t, S.help, W / 2, H - 92, '700 11px system-ui, sans-serif', '#e9d5ff', 'center', W - 20);
    const by = H - 70;
    button(t, 8, by, 84, 56, S.undo, '#4c3d6e', undo, rows.length < 2 || solved);
    button(t, 100, by, W - 200, 56, S.ring, '#b45309', ring, solved);
    button(t, W - 92, by, 84, 56, S.tip, '#6d28d9', tip, solved);
    if (solved) renderSolved(t);
  };

  const renderSolved = (t: CanvasRenderingContext2D) => {
    if (time - solvedT < 1.4 && !rm()) return;
    hits = [];
    t.fillStyle = 'rgba(15,10,25,0.9)';
    roundRectPath(t, 24, 200, W - 48, 250, 18);
    t.fill();
    text(t, S.solved, W / 2, 238, '900 24px Georgia, serif', '#fde68a', 'center');
    const st = Math.max(1, starsFor(rows.length - 1, p.par) - tips);
    for (let q = 0; q < 3; q++) text(t, '★', W / 2 + (q - 1) * 44, 282, '900 34px system-ui, sans-serif', q < st ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    text(t, S.used(rows.length - 1, p.par), W / 2, 318, '800 13px system-ui, sans-serif', '#e9d5ff', 'center');
    if (tips) text(t, S.tips(tips), W / 2, 338, '700 11px system-ui, sans-serif', '#c4b5fd', 'center');
    if (k + 1 < PEAL_COUNT) button(t, 60, 352, W - 120, 44, S.next, '#16a34a', () => open(k + 1));
    button(t, 60, 402, W - 120, 38, S.peals, '#4c3d6e', toMenu);
  };

  const renderMenu = (t: CanvasRenderingContext2D) => {
    t.fillStyle = BG;
    t.fillRect(0, 0, W, H);
    // A ring of eight bells swinging in rounds.
    for (let b = 1; b <= 8; b++) {
      const x = 40 + (b - 1) * 40;
      if (!rm() && Math.floor(time * 4) % 10 === b - 1 && time - swingAt[b]! > 1) swingAt[b] = time;
      t.fillStyle = '#4a3726';
      t.fillRect(x - 18, 24, 36, 4);
      const g = t.createLinearGradient(x - 14, 0, x + 14, 0);
      g.addColorStop(0, '#a16207');
      g.addColorStop(0.45, '#fde68a');
      g.addColorStop(1, '#854d0e');
      const since = time - swingAt[b]!;
      const sw = rm() || since > 0.6 ? 0 : Math.sin(since * Math.PI * 3.3) * (0.6 - since);
      t.save();
      t.translate(x, 28);
      t.rotate(sw);
      t.fillStyle = g;
      t.beginPath();
      t.moveTo(-7, 0);
      t.quadraticCurveTo(-9, 18, -15, 26);
      t.lineTo(15, 26);
      t.quadraticCurveTo(9, 18, 7, 0);
      t.fill();
      t.restore();
    }
    text(t, S.title, W / 2, 84, '900 30px Georgia, serif', '#fde68a', 'center');
    text(t, S.subtitle, W / 2, 110, '700 12px system-ui, sans-serif', '#c4b5fd', 'center');
    text(t, `★ ${total()} / ${PEAL_COUNT * 3}`, W / 2, 130, '800 13px system-ui, sans-serif', '#facc15', 'center');
    const open_ = unlocked();
    for (let c = 0; c < 3; c++) {
      const y = 146 + c * 150;
      text(t, S.chapters[c]!, 14, y + 8, '800 12px system-ui, sans-serif', '#e9d5ff');
      for (let j = 0; j < CHAPTER_SIZE; j++) {
        const i = c * CHAPTER_SIZE + j;
        const x = 12 + (j % 4) * 85;
        const yy = y + 18 + Math.floor(j / 4) * 62;
        const can = i <= open_;
        const pl = peals[i]!;
        t.fillStyle = can ? '#3b2f5c' : 'rgba(255,255,255,0.05)';
        roundRectPath(t, x, yy, 79, 56, 8);
        t.fill();
        if (kb && hits.length === focus) {
          t.strokeStyle = '#38bdf8';
          t.lineWidth = 3;
          t.stroke();
        }
        if (can) {
          text(t, S.names[pl.name]!, x + 39.5, yy + 15, '800 11px system-ui, sans-serif', '#fde68a', 'center', 72);
          text(t, `${pl.bells} 🔔`, x + 39.5, yy + 31, '700 10px system-ui, sans-serif', '#c4b5fd', 'center');
          for (let q = 0; q < 3; q++) text(t, '★', x + 27 + q * 12, yy + 46, '900 10px system-ui, sans-serif', q < stars[i]! ? '#facc15' : 'rgba(255,255,255,0.18)', 'center');
        } else text(t, '🔒', x + 39.5, yy + 28, '14px system-ui, sans-serif', '#78716c', 'center');
        hits.push({ x, y: yy, w: 79, h: 56, off: !can, on: () => open(i) });
      }
    }
    if (total() > 0) button(t, 120, H - 42, W - 240, 32, S.finish, '#4c3d6e', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'menu') renderMenu(t);
    else renderPlay(t);
  };

  const say = (s: string) => {
    flash = s;
    flashT = time;
    beep(snd(), 160, 90, 'square', 0.03);
  };
  /** Sound the row: each bell in turn, treble highest. */
  const strike = (r: number[]) => {
    const gapT = 0.16;
    strikes = r.map((bell, i) => ({ bell, at: time + i * gapT }));
  };
  const toggle = (i: number) => {
    if (solved || i < 0 || i >= p.bells - 1) return;
    pick[i] = !pick[i];
    if (pick[i]) {
      if (i > 0) pick[i - 1] = false;
      if (i + 1 < pick.length) pick[i + 1] = false;
    }
    beep(snd(), 600, 25, 'triangle', 0.02);
  };
  const ring = () => {
    if (solved) return;
    const pairs = pick.map((on, i) => (on ? i : -1)).filter((i) => i >= 0);
    if (!pairs.length) return say(S.pick);
    if (!allowed(row(), pairs, p.rule)) return say(S.broken);
    const next = applyChange(row(), pairs)!;
    rows.push(next);
    pick = new Array(p.bells - 1).fill(false);
    strike(next);
    haptic(ctx.settings.vibration, 10);
    if (same(next, p.target)) {
      solved = true;
      solvedT = time;
      const st = Math.max(1, starsFor(rows.length - 1, p.par) - tips);
      stars[k] = Math.max(stars[k]!, st);
      save();
      focus = 0;
    }
  };
  const undo = () => {
    if (rows.length < 2 || solved) return;
    rows.pop();
    pick = new Array(p.bells - 1).fill(false);
  };
  const tip = () => {
    if (solved) return;
    dist ??= distances(p.bells, p.target, p.rule);
    const ch = tipFrom(row(), p.rule, dist);
    if (!ch) return;
    // Showing the same tip again is free.
    const showing = pick.every((on, i) => on === ch.includes(i));
    if (!showing) tips++;
    pick = new Array(p.bells - 1).fill(false);
    for (const i of ch) pick[i] = true;
  };
  const open = (i: number) => {
    k = i;
    p = peals[i]!;
    rows = [rounds(p.bells)];
    pick = new Array(p.bells - 1).fill(false);
    gap = 0;
    tips = 0;
    dist = null;
    solved = false;
    screen = 'play';
    focus = -1;
    strike(rows[0]!);
  };
  const toMenu = () => {
    screen = 'menu';
    strikes = [];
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
    while (strikes.length && strikes[0]!.at <= time) {
      const s = strikes.shift()!;
      swingAt[s.bell] = time;
      beep(snd(), NOTE[s.bell - 1 + (8 - p.bells)]!, 420, 'sine', 0.05);
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < PEAL_COUNT && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    restored = true;
    screen = 'menu';
    strikes = [];
    ended = false;
    lastStatus = '';
    focus = unlocked();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __belfry: () => ({ stars, open, toggle, ring, tip, get rows() { return rows; }, get p() { return p; } }) });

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
        if (playing) {
          // Tap between two bells in the current row (or on its swap mark) to pick that pair.
          const show = Math.min(rows.length - 1, 10);
          const cy = 216 + show * 22 + 22;
          if (a.y > cy - 26 && a.y < cy + 48) {
            let best = -1;
            let bestD = cellW() * 0.6;
            for (let i = 0; i < p.bells - 1; i++) {
              const dx = Math.abs(a.x - (colX(i) + colX(i + 1)) / 2);
              if (dx < bestD) {
                bestD = dx;
                best = i;
              }
            }
            toggle(best);
          }
        }
        return;
      }
      kb = true;
      if (playing) {
        if (a.type === 'direction' && a.pressed) {
          if (a.dir === 'left') gap = Math.max(0, gap - 1);
          else if (a.dir === 'right') gap = Math.min(p.bells - 2, gap + 1);
          else toggle(gap);
        } else if (a.type === 'primary') ring();
        else if (a.type === 'digit') {
          if (a.value === 0) undo();
          else if (a.value < p.bells) toggle(a.value - 1);
        } else if (a.type === 'key') {
          if (a.key === 'e') tip();
          else toMenu();
        }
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
