import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { dailyRng } from '../shared/daily';
import { createWordState, hint, lineCells, submit, type WordState } from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 600;
const GY = 50;
const HINT = { w: 120, h: 38, y: H - 48 };
const COLORS = ['#f87171', '#fbbf24', '#4ade80', '#60a5fa', '#c084fc', '#2dd4bf', '#fb923c', '#f472b6', '#a3e635', '#38bdf8'];

const fmtTime = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export default function createWordSearch(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  const build = () =>
    createWordState(ctx.daily ? dailyRng(ctx.daily, 'word-search') : rng, toDifficulty(ctx.variant()), S.themes ?? undefined, S.fill ?? undefined);
  let s: WordState = build();
  let drag: { c0: number; r0: number; c1: number; r1: number; moved: boolean } | null = null;
  let anchor: { c: number; r: number } | null = null; // first tap of tap-tap selection
  let cursor = { c: 0, r: 0 };
  let keyboard = false;
  let flash: { index: number; t: number } | null = null;
  let miss = 0;
  let endT = -1;

  const geom = () => {
    const cell = Math.min(Math.floor((W - 20) / s.size), 38);
    return { cell, gx: (W - cell * s.size) / 2 };
  };
  const found = () => s.words.filter((w) => w.found).length;
  const status = () => ctx.onStatus?.(S.status(s.theme, found(), s.words.length));

  const trySubmit = (c0: number, r0: number, c1: number, r1: number) => {
    const cells = lineCells(s.size, c0, r0, c1, r1);
    const i = submit(s, cells);
    const sound = ctx.settings.sound;
    if (i >= 0) {
      flash = { index: i, t: 0 };
      beep(sound, 660 + found() * 40, 120, 'triangle');
      haptic(ctx.settings.vibration, 15);
      if (s.done) {
        beep(sound, 1046, 300, 'triangle');
        haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
        endT = 0;
      }
    } else if (cells.length > 1) {
      beep(sound, 160, 60, 'triangle');
      miss = 0.3;
    }
    ctx.onScore(s.score);
    status();
  };

  const update = (dt: number) => {
    if (!s.done) s.time += dt;
    if (flash && (flash.t += dt) > 0.8) flash = null;
    miss = Math.max(0, miss - dt);
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.5) {
        endT = -1;
        loop.stop();
        render();
        ctx.onGameOver(s.score);
      }
    }
  };

  const capsule = (g: CanvasRenderingContext2D, c0: number, r0: number, c1: number, r1: number, color: string, width: number) => {
    const { cell, gx } = geom();
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(gx + c0 * cell + cell / 2, GY + r0 * cell + cell / 2);
    g.lineTo(gx + c1 * cell + cell / 2 + 0.01, GY + r1 * cell + cell / 2);
    g.stroke();
    g.lineCap = 'butt';
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const { cell, gx } = geom();

    g.font = '800 18px system-ui, sans-serif';
    g.fillStyle = palette.text;
    g.textAlign = 'left';
    g.fillText(s.theme, gx, 32);
    g.font = '600 14px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    g.textAlign = 'right';
    g.fillText(fmtTime(s.time), W - gx, 32);

    g.fillStyle = '#f1f5f9';
    roundRectPath(g, gx - 4, GY - 4, cell * s.size + 8, cell * s.size + 8, 10);
    g.fill();

    // Found words, then the current selection.
    s.words.forEach((w, i) => {
      if (!w.found) return;
      const pulse = flash?.index === i ? 1 + Math.sin(flash.t * 20) * 0.1 * (1 - flash.t / 0.8) : 1;
      const a = COLORS[w.color % COLORS.length]!;
      g.globalAlpha = 0.45;
      capsule(g, w.c, w.r, w.c + w.dc * (w.word.length - 1), w.r + w.dr * (w.word.length - 1), a, cell * 0.78 * pulse);
      g.globalAlpha = 1;
    });
    const sel = drag ? lineCells(s.size, drag.c0, drag.r0, drag.c1, drag.r1) : anchor ? [anchor] : [];
    if (sel.length) {
      const a = sel[0]!;
      const b = sel[sel.length - 1]!;
      g.globalAlpha = 0.55;
      capsule(g, a.c, a.r, b.c, b.r, miss ? palette.red : '#93c5fd', cell * 0.78);
      g.globalAlpha = 1;
    }
    if (s.hinted >= 0) {
      const w = s.words[s.hinted]!;
      const pulse = 0.5 + 0.5 * Math.sin(s.time * 8);
      g.strokeStyle = `rgba(245,158,11,${0.5 + 0.5 * pulse})`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(gx + w.c * cell + cell / 2, GY + w.r * cell + cell / 2, cell * 0.42, 0, Math.PI * 2);
      g.stroke();
    }
    if (keyboard) {
      g.strokeStyle = palette.violet;
      g.lineWidth = 2.5;
      g.strokeRect(gx + cursor.c * cell + 2, GY + cursor.r * cell + 2, cell - 4, cell - 4);
    }

    g.fillStyle = '#0f172a';
    g.font = `700 ${Math.round(cell * 0.55)}px ui-monospace, Menlo, monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < s.grid.length; i++) {
      g.fillText(s.grid[i]!, gx + (i % s.size) * cell + cell / 2, GY + Math.floor(i / s.size) * cell + cell / 2 + 1);
    }
    g.textBaseline = 'alphabetic';

    // Word list in two columns.
    const listY = GY + cell * s.size + 30;
    const colW = (W - gx * 2) / 2;
    s.words.forEach((w, i) => {
      const x = gx + (i % 2) * colW + 10;
      const y = listY + Math.floor(i / 2) * 24;
      g.font = '700 15px system-ui, sans-serif';
      g.textAlign = 'left';
      if (w.found) {
        g.fillStyle = COLORS[w.color % COLORS.length]!;
        g.beginPath();
        g.arc(x - 2, y - 5, 4, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(230,237,247,0.4)';
        g.fillText(w.word, x + 8, y);
        const tw = g.measureText(w.word).width;
        g.fillRect(x + 8, y - 5, tw, 1.5);
      } else {
        g.fillStyle = i === s.hinted ? palette.orange : palette.text;
        g.fillText(w.word, x + 8, y);
      }
    });

    g.fillStyle = s.done ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.1)';
    roundRectPath(g, (W - HINT.w) / 2, HINT.y, HINT.w, HINT.h, 12);
    g.fill();
    g.fillStyle = palette.text;
    g.font = '600 14px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(S.hint, W / 2, HINT.y + 24);

    if (s.done) {
      g.fillStyle = 'rgba(2,6,23,0.7)';
      roundRectPath(g, 30, GY + (cell * s.size) / 2 - 30, W - 60, 56, 14);
      g.fill();
      g.fillStyle = palette.amber;
      g.font = '800 26px system-ui, sans-serif';
      g.fillText(S.allFound(fmtTime(s.time)), W / 2, GY + (cell * s.size) / 2 + 6);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = build();
    drag = null;
    anchor = null;
    flash = null;
    endT = -1;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __wordState?: () => WordState }).__wordState = () => s;
  }

  const cellAt = (x: number, y: number) => {
    const { cell, gx } = geom();
    const c = Math.floor((x - gx) / cell);
    const r = Math.floor((y - GY) / cell);
    return c >= 0 && c < s.size && r >= 0 && r < s.size ? { c, r } : null;
  };

  const doHint = () => {
    if (hint(s) >= 0) beep(ctx.settings.sound, 760, 60, 'triangle');
    ctx.onScore(s.score);
  };

  return {
    start: () => loop.start(),
    pause() {
      drag = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (endT >= 0 || s.done) return;
      if (action.type === 'pointer') {
        const { x, y } = action;
        if (action.phase === 'down') {
          keyboard = false;
          if (y >= HINT.y && y <= HINT.y + HINT.h && Math.abs(x - W / 2) < HINT.w / 2) return doHint();
          const p = cellAt(x, y);
          if (p) drag = { c0: p.c, r0: p.r, c1: p.c, r1: p.r, moved: false };
          return;
        }
        if (!drag) return;
        // Clamp to the grid so a drag that overshoots still counts.
        const { cell, gx } = geom();
        const c = Math.max(0, Math.min(s.size - 1, Math.floor((x - gx) / cell)));
        const r = Math.max(0, Math.min(s.size - 1, Math.floor((y - GY) / cell)));
        if (c !== drag.c0 || r !== drag.r0) drag.moved = true;
        drag.c1 = c;
        drag.r1 = r;
        if (action.phase === 'up') {
          const d = drag;
          drag = null;
          if (d.moved) {
            anchor = null;
            trySubmit(d.c0, d.r0, d.c1, d.r1);
          } else if (anchor && (anchor.c !== d.c0 || anchor.r !== d.r0)) {
            // Second tap: select from the first tap to here.
            const a = anchor;
            anchor = null;
            trySubmit(a.c, a.r, d.c0, d.r0);
          } else {
            anchor = anchor ? null : { c: d.c0, r: d.r0 };
            beep(ctx.settings.sound, 520, 20, 'square');
          }
        }
        return;
      }
      if (action.type === 'direction' && action.pressed) {
        keyboard = true;
        const dd = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action.dir];
        cursor = { c: (cursor.c + dd[0]! + s.size) % s.size, r: (cursor.r + dd[1]! + s.size) % s.size };
        if (anchor) drag = { c0: anchor.c, r0: anchor.r, c1: cursor.c, r1: cursor.r, moved: true };
        return;
      }
      if (action.type === 'primary') {
        keyboard = true;
        if (!anchor) {
          anchor = { ...cursor };
          return;
        }
        const a = anchor;
        anchor = null;
        drag = null;
        trySubmit(a.c, a.r, cursor.c, cursor.r);
        return;
      }
      if (action.type === 'digit' && action.value === 0) doHint();
    },
    dispose: () => loop.stop(),
  };
}
