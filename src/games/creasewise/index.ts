import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { clone, fold, LEVELS, makePuzzle, matches, newCareer, sameFold, score, starsFor, unlockedTo, type Career, type Fold, type Puzzle, type Sheet, type Stack, type Sym } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'creasewise:career';
const GLYPH_COL = ['', '#dc2626', '#2563eb', '#16a34a', '#d97706', '#db2777', '#7c3aed'];
const AREA = { x: 15, y: 196, w: 330, h: 330 };

type Screen = 'map' | 'fold';

export default function createCreasewise(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  let c: Career = newCareer();
  let screen: Screen = 'map';
  let level = 0;
  let pz: Puzzle | null = null;
  let sheet: Sheet | null = null;
  let history: Sheet[] = [];
  let moves: Fold[] = [];
  let anim: { from: Sheet; fd: Fold; t: number } | null = null;
  let solved = false;
  let hinted = false;
  let hintFold: Fold | null = null;
  let hintMsg = -10;
  let drag: { x: number; y: number; cx: number; cy: number } | null = null;
  let cursor = { x: 0, y: 0 };
  let grab = false;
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
  const totalStars = () => c.stars.reduce((a, b) => a + b, 0);
  const status = () => {
    ctx.onScore(score(c));
    const s = S.status(totalStars(), c.stars.filter((x) => x > 0).length);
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
      t.strokeStyle = '#1e293b';
      t.lineWidth = 3;
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };

  const glyph = (t: CanvasRenderingContext2D, g: Sym, x: number, y: number, z: number, alpha = 1) => {
    if (!g) return;
    t.globalAlpha = alpha;
    t.fillStyle = GLYPH_COL[g]!;
    const r = z * 0.3;
    t.beginPath();
    if (g === 1) t.arc(x, y, r, 0, Math.PI * 2);
    else if (g === 2) {
      t.moveTo(x, y - r);
      t.lineTo(x + r, y + r * 0.8);
      t.lineTo(x - r, y + r * 0.8);
    } else if (g === 3) t.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    else if (g === 4)
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const rr = k % 2 ? r * 0.45 : r * 1.1;
        if (k) t.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else t.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
    else if (g === 5) {
      t.moveTo(x, y + r);
      t.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
      t.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r);
    } else {
      t.arc(x, y, r, Math.PI * 0.25, Math.PI * 1.75);
      t.arc(x + r * 0.45, y, r * 0.75, Math.PI * 1.6, Math.PI * 0.4, true);
    }
    t.closePath();
    t.fill();
    t.globalAlpha = 1;
  };

  /** One square of paper: its stack depth, the face up, and a faint ghost of what is printed underneath. */
  const square = (t: CanvasRenderingContext2D, st: Stack, x: number, y: number, w: number, h: number, flipped: boolean) => {
    const depth = Math.min(4, st.length - 1);
    for (let k = depth; k > 0; k--) {
      t.fillStyle = k % 2 ? '#e7d8b0' : '#f1e5c4';
      t.fillRect(x + k * 1.5, y + k * 1.5, w, h);
    }
    const l = flipped ? st[0]! : st[st.length - 1]!;
    const faceUp = flipped ? !l.up : l.up;
    t.fillStyle = faceUp ? '#fdf6e3' : '#f5ead0';
    t.fillRect(x, y, w, h);
    t.strokeStyle = 'rgba(120,90,40,0.25)';
    t.lineWidth = 1;
    t.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const z = Math.min(Math.abs(w), h);
    const shown = faceUp ? l.f : l.b;
    const hidden = faceUp ? l.b : l.f;
    if (Math.abs(w) > 6) {
      glyph(t, hidden, x + w / 2, y + h / 2, z * 0.8, 0.12);
      glyph(t, shown, x + w / 2, y + h / 2, z);
    }
  };

  const layout = (sh: Sheet) => {
    const z = Math.min(56, Math.floor(AREA.w / sh.w), Math.floor(AREA.h / sh.h));
    return { z, ox: AREA.x + (AREA.w - z * sh.w) / 2, oy: AREA.y + (AREA.h - z * sh.h) / 2 };
  };

  const drawSheet = (t: CanvasRenderingContext2D, sh: Sheet) => {
    const { z, ox, oy } = layout(sh);
    t.fillStyle = 'rgba(0,0,0,0.12)';
    t.fillRect(ox + 6, oy + 8, z * sh.w, z * sh.h);
    for (let y = 0; y < sh.h; y++)
      for (let x = 0; x < sh.w; x++) {
        const st = sh.cells[y * sh.w + x]!;
        if (st.length) square(t, st, ox + x * z, oy + y * z, z, z, false);
      }
    // Creases.
    t.strokeStyle = 'rgba(120,90,40,0.35)';
    t.setLineDash([3, 4]);
    t.lineWidth = 1;
    for (let k = 1; k < sh.w; k++) {
      t.beginPath();
      t.moveTo(ox + k * z, oy);
      t.lineTo(ox + k * z, oy + sh.h * z);
      t.stroke();
    }
    for (let k = 1; k < sh.h; k++) {
      t.beginPath();
      t.moveTo(ox, oy + k * z);
      t.lineTo(ox + sh.w * z, oy + k * z);
      t.stroke();
    }
    t.setLineDash([]);
    return { z, ox, oy };
  };

  /** The moving part swings over the crease. */
  const drawAnim = (t: CanvasRenderingContext2D, a: { from: Sheet; fd: Fold; t: number }) => {
    const sh = a.from;
    const { z, ox, oy } = layout(sh);
    const cos = Math.cos(Math.PI * Math.min(1, a.t));
    const v = a.fd.axis === 'v';
    const moving = (x: number, y: number) => {
      const along = v ? x : y;
      return a.fd.dir === 1 ? along < a.fd.k : along >= a.fd.k;
    };
    for (const pass of [false, true])
      for (let y = 0; y < sh.h; y++)
        for (let x = 0; x < sh.w; x++) {
          const st = sh.cells[y * sh.w + x]!;
          if (!st.length || moving(x, y) !== pass) continue;
          if (!pass) {
            square(t, st, ox + x * z, oy + y * z, z, z, false);
            continue;
          }
          const crease = (v ? ox : oy) + a.fd.k * z;
          const p0 = (v ? ox + x * z : oy + y * z) - crease;
          const p1 = p0 + z;
          const q0 = crease + p0 * cos;
          const q1 = crease + p1 * cos;
          const lo = Math.min(q0, q1);
          const size = Math.abs(q1 - q0);
          t.save();
          t.shadowColor = 'rgba(0,0,0,0.25)';
          t.shadowBlur = 10;
          if (v) square(t, st, lo, oy + y * z - Math.sin(Math.PI * a.t) * 6, size, z, cos < 0);
          else square(t, st, ox + x * z, lo - Math.sin(Math.PI * a.t) * 6, z, size, cos < 0);
          t.restore();
        }
  };

  const foldFrom = (sh: Sheet, col: number, row: number, dir: 'left' | 'right' | 'up' | 'down'): Fold | null => {
    if (dir === 'right' && col + 1 <= sh.w - 1) return { axis: 'v', k: col + 1, dir: 1 };
    if (dir === 'left' && col >= 1) return { axis: 'v', k: col, dir: -1 };
    if (dir === 'down' && row + 1 <= sh.h - 1) return { axis: 'h', k: row + 1, dir: 1 };
    if (dir === 'up' && row >= 1) return { axis: 'h', k: row, dir: -1 };
    return null;
  };

  const renderFold = (t: CanvasRenderingContext2D) => {
    if (!pz || !sheet) return;
    const bg = t.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#e0e7ff');
    bg.addColorStop(1, '#c7d2fe');
    t.fillStyle = bg;
    t.fillRect(0, 0, W, H);
    // Cutting-mat grid.
    t.strokeStyle = 'rgba(99,102,241,0.12)';
    t.lineWidth = 1;
    for (let x = 0; x < W; x += 20) {
      t.beginPath();
      t.moveTo(x, 0);
      t.lineTo(x, H);
      t.stroke();
    }
    for (let y = 0; y < H; y += 20) {
      t.beginPath();
      t.moveTo(0, y);
      t.lineTo(W, y);
      t.stroke();
    }
    text(t, S.level(level + 1), 14, 22, '900 16px Georgia, serif', '#312e81');
    text(t, S.folds(moves.length, pz.par), 14, 42, '700 11px system-ui, sans-serif', '#4338ca');
    button(t, W - 44, 8, 36, 30, '☰', '#6366f1', () => {
      screen = 'map';
      focus = 0;
    });
    // Target card.
    const tz = Math.min(26, Math.floor(150 / pz.tw), Math.floor(100 / pz.th));
    const cw = pz.tw * tz + 24;
    const cx = W / 2 - cw / 2;
    t.fillStyle = '#fff';
    roundRectPath(t, cx, 58, cw, pz.th * tz + 34, 10);
    t.fill();
    text(t, S.target, W / 2, 70, '800 10px system-ui, sans-serif', '#6366f1', 'center');
    for (let y = 0; y < pz.th; y++)
      for (let x = 0; x < pz.tw; x++) {
        const g = pz.target[y * pz.tw + x];
        const px = cx + 12 + x * tz;
        const py = 80 + y * tz;
        if (g === null || g === undefined) continue;
        t.fillStyle = '#fdf6e3';
        t.fillRect(px, py, tz - 1, tz - 1);
        glyph(t, g, px + tz / 2, py + tz / 2, tz);
      }
    if (anim) drawAnim(t, anim);
    else {
      const { z, ox, oy } = drawSheet(t, sheet);
      // Drag preview: tint the part that would move.
      let pv: Fold | null = null;
      if (drag) pv = drag.cx !== drag.x || drag.cy !== drag.y ? previewFold() : null;
      if (kb && !solved) {
        t.strokeStyle = grab ? '#f59e0b' : '#4f46e5';
        t.lineWidth = 3;
        t.strokeRect(ox + cursor.x * z + 2, oy + cursor.y * z + 2, z - 4, z - 4);
      }
      const show = pv ?? hintFold;
      if (show) {
        const v = show.axis === 'v';
        t.fillStyle = pv ? 'rgba(99,102,241,0.18)' : `rgba(245,158,11,${0.2 + 0.15 * Math.sin(time * 5)})`;
        for (let y = 0; y < sheet.h; y++)
          for (let x = 0; x < sheet.w; x++) {
            const along = v ? x : y;
            if ((show.dir === 1 ? along < show.k : along >= show.k) && sheet.cells[y * sheet.w + x]!.length) t.fillRect(ox + x * z, oy + y * z, z, z);
          }
        t.strokeStyle = pv ? '#4f46e5' : '#f59e0b';
        t.lineWidth = 3;
        t.beginPath();
        if (v) {
          t.moveTo(ox + show.k * z, oy - 8);
          t.lineTo(ox + show.k * z, oy + sheet.h * z + 8);
        } else {
          t.moveTo(ox - 8, oy + show.k * z);
          t.lineTo(ox + sheet.w * z + 8, oy + show.k * z);
        }
        t.stroke();
      }
    }
    if (level < 2 && moves.length === 0 && !solved) {
      text(t, S.hint, W / 2, 540, '700 11px system-ui, sans-serif', '#312e81', 'center', W - 16);
      text(t, S.hint2, W / 2, 556, '600 10px system-ui, sans-serif', '#4338ca', 'center', W - 16);
    }
    if (time - hintMsg < 2) text(t, S.offTrack, W / 2, 548, '800 12px system-ui, sans-serif', '#b45309', 'center');
    const bw = (W - 40) / 3;
    button(t, 14, 572, bw, 44, S.undo, '#4f46e5', undo, !history.length || !!anim);
    button(t, 20 + bw, 572, bw, 44, S.reset, '#6366f1', reset_, !history.length || !!anim);
    button(t, 26 + bw * 2, 572, bw, 44, S.help, '#d97706', hint, solved || !!anim);
    if (solved && !anim) renderSolved(t);
  };

  const renderSolved = (t: CanvasRenderingContext2D) => {
    if (!pz) return;
    hits = [];
    t.fillStyle = 'rgba(49,46,129,0.78)';
    t.fillRect(0, 170, W, 300);
    text(t, S.solved, W / 2, 222, '900 30px Georgia, serif', '#fef3c7', 'center');
    const st = Math.min(hinted ? 2 : 3, starsFor(pz, moves.length));
    for (let k = 0; k < 3; k++) text(t, '★', W / 2 + (k - 1) * 44, 274, '900 36px system-ui, sans-serif', k < st ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    text(t, S.folds(moves.length, pz.par), W / 2, 314, '700 13px system-ui, sans-serif', '#e0e7ff', 'center');
    if (level + 1 < LEVELS) button(t, 70, 342, W - 140, 44, S.next, '#16a34a', () => open(level + 1));
    button(t, 70, 396, W - 140, 40, S.map, '#475569', () => {
      screen = 'map';
      focus = 0;
    });
  };

  const renderMap = (t: CanvasRenderingContext2D) => {
    const bg = t.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#312e81');
    bg.addColorStop(1, '#6366f1');
    t.fillStyle = bg;
    t.fillRect(0, 0, W, H);
    // A folded paper crane-ish emblem.
    t.fillStyle = '#fdf6e3';
    t.beginPath();
    t.moveTo(W / 2 - 40, 60);
    t.lineTo(W / 2, 30 + (rm() ? 0 : Math.sin(time * 2) * 4));
    t.lineTo(W / 2 + 40, 60);
    t.lineTo(W / 2, 74);
    t.closePath();
    t.fill();
    t.fillStyle = '#f1e5c4';
    t.beginPath();
    t.moveTo(W / 2, 30 + (rm() ? 0 : Math.sin(time * 2) * 4));
    t.lineTo(W / 2, 74);
    t.lineTo(W / 2 + 40, 60);
    t.closePath();
    t.fill();
    text(t, S.title, W / 2, 100, '900 28px Georgia, serif', '#fff', 'center');
    text(t, S.subtitle, W / 2, 124, '700 12px system-ui, sans-serif', '#c7d2fe', 'center');
    text(t, `★ ${totalStars()}`, W / 2, 146, '800 13px system-ui, sans-serif', '#facc15', 'center');
    const open_ = unlockedTo(c);
    for (let i = 0; i < LEVELS; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = 16 + col * 66;
      const y = 166 + row * 72;
      const can = i <= open_;
      t.fillStyle = can ? '#fdf6e3' : 'rgba(255,255,255,0.12)';
      roundRectPath(t, x, y, 60, 64, 8);
      t.fill();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#facc15';
        t.lineWidth = 3;
        t.stroke();
      }
      // Dog-eared corner.
      if (can) {
        t.fillStyle = '#e7d8b0';
        t.beginPath();
        t.moveTo(x + 46, y);
        t.lineTo(x + 60, y + 14);
        t.lineTo(x + 46, y + 14);
        t.fill();
      }
      text(t, can ? String(i + 1) : '🔒', x + 30, y + 26, '900 17px Georgia, serif', can ? '#312e81' : '#a5b4fc', 'center');
      for (let k = 0; k < 3; k++) text(t, '★', x + 17 + k * 13, y + 50, '900 11px system-ui, sans-serif', k < c.stars[i]! ? '#d97706' : 'rgba(99,102,241,0.25)', 'center');
      hits.push({ x, y, w: 60, h: 64, off: !can, on: () => open(i) });
    }
    if (totalStars() > 0) button(t, 120, H - 46, W - 240, 32, S.finish, '#1e1b4b', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'map' || !pz) renderMap(t);
    else renderFold(t);
  };

  const open = (i: number) => {
    level = i;
    pz = makePuzzle(i);
    sheet = clone(pz.start);
    history = [];
    moves = [];
    anim = null;
    solved = false;
    hinted = false;
    hintFold = null;
    cursor = { x: 0, y: 0 };
    grab = false;
    screen = 'fold';
    focus = -1;
  };
  const doFold = (fd: Fold) => {
    if (!sheet || !pz || solved || anim) return;
    history.push(sheet);
    moves.push(fd);
    const from = sheet;
    sheet = fold(sheet, fd);
    anim = rm() ? null : { from, fd, t: 0 };
    hintFold = null;
    cursor = { x: Math.min(cursor.x, sheet.w - 1), y: Math.min(cursor.y, sheet.h - 1) };
    beep(snd(), 520 - moves.length * 20, 90, 'triangle', 0.04);
    haptic(ctx.settings.vibration, 12);
    if (matches(sheet, pz)) {
      solved = true;
      const st = Math.min(hinted ? 2 : 3, starsFor(pz, moves.length));
      c.stars[level] = Math.max(c.stars[level]!, st);
      save();
      focus = 0;
      setTimeout(() => {
        for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 4), 150, 'sine', 0.05);
      }, rm() ? 0 : 380);
    }
  };
  const undo = () => {
    if (!history.length || anim) return;
    sheet = history.pop()!;
    moves.pop();
    solved = false;
    hintFold = null;
    focus = -1;
    beep(snd(), 300, 50, 'sine', 0.03);
  };
  const reset_ = () => {
    if (!pz || !history.length || anim) return;
    sheet = clone(pz.start);
    history = [];
    moves = [];
    solved = false;
    hintFold = null;
    focus = -1;
  };
  const hint = () => {
    if (!pz || solved) return;
    const onTrack = moves.every((m, i) => pz!.solution[i] && sameFold(m, pz!.solution[i]!));
    if (!onTrack) {
      hintMsg = time;
      return;
    }
    hintFold = pz.solution[moves.length] ?? null;
    hinted = true;
  };
  const previewFold = (): Fold | null => {
    if (!drag || !sheet) return null;
    const dx = drag.cx - drag.x;
    const dy = drag.cy - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return null;
    const { z, ox, oy } = layout(sheet);
    const col = Math.floor((drag.x - ox) / z);
    const row = Math.floor((drag.y - oy) / z);
    if (col < 0 || row < 0 || col >= sheet.w || row >= sheet.h) return null;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    return foldFrom(sheet, col, row, dir);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(KEY, c);
    ctx.onShareText?.(S.share(totalStars(), c.stars.filter((x) => x > 0).length));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const update = (dt: number) => {
    time += dt;
    if (anim) {
      anim.t += dt / 0.38;
      if (anim.t >= 1) anim = null;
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
        saved.stars.forEach((v, i) => i < LEVELS && (c.stars[i] = Math.max(0, Math.min(3, v | 0))));
      }
    }
    restored = true;
    pz = null;
    sheet = null;
    screen = 'map';
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __crease: () => ({ c, pz, sheet, doFold }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      drag = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const folding = screen === 'fold' && sheet && !solved;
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
          if (folding && !anim) drag = { x: a.x, y: a.y, cx: a.x, cy: a.y };
        } else if (a.phase === 'move' && drag) {
          drag.cx = a.x;
          drag.cy = a.y;
        } else if (a.phase === 'up' && drag) {
          drag.cx = a.x;
          drag.cy = a.y;
          const fd = previewFold();
          drag = null;
          if (fd) doFold(fd);
        }
        return;
      }
      kb = true;
      if (folding && sheet) {
        if ((a.type === 'digit' && a.value === 0) || (a.type === 'key' && a.key === 'q')) return undo();
        if (a.type === 'key' && a.key === 'e') return hint();
        if (a.type === 'primary') grab = !grab;
        else if (a.type === 'direction' && a.pressed) {
          if (grab) {
            const fd = foldFrom(sheet, cursor.x, cursor.y, a.dir);
            grab = false;
            if (fd) doFold(fd);
          } else {
            const [dx, dy] = a.dir === 'left' ? [-1, 0] : a.dir === 'right' ? [1, 0] : a.dir === 'up' ? [0, -1] : [0, 1];
            cursor = { x: Math.max(0, Math.min(sheet.w - 1, cursor.x + dx)), y: Math.max(0, Math.min(sheet.h - 1, cursor.y + dy)) };
          }
        }
        return;
      }
      if (screen === 'fold' && ((a.type === 'digit' && a.value === 0) || (a.type === 'key' && a.key === 'q'))) return undo();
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

