import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawButton, hit, type Btn } from '../shared/ui';
import { col, generate, lineDone, points, row, solvedBy, type Puzzle } from './logic';
import { PICTURES, pictureBook, pictureStars } from './pictures';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { dailyRng } from '../shared/daily';
import { STRINGS } from './strings';

export const W = 360;
export const H = 560;
const TOP = 58;
const BTN_Y = H - 62;
const FILL_BTN: Btn = { x: 16, y: BTN_Y, w: 104, h: 46 };
const CROSS_BTN: Btn = { x: 128, y: BTN_Y, w: 104, h: 46 };
const HINT_BTN: Btn = { x: W - 120, y: BTN_Y, w: 104, h: 46 };

const KEY = 'nonogram:book';
type Screen = 'menu' | 'quick' | 'map' | 'picture' | 'cleared' | 'daily';

interface Layout {
  cell: number;
  gx: number;
  gy: number;
  clueStep: number;
  font: number;
}

function layoutFor(p: Puzzle): Layout {
  const maxRow = Math.max(1, ...p.rows.map((c) => c.length));
  const maxCol = Math.max(1, ...p.cols.map((c) => c.length));
  const cell = Math.min(44, Math.floor(344 / (p.n + maxRow * 0.55)), Math.floor((BTN_Y - TOP - 16) / (p.n + maxCol * 0.55)));
  const clueStep = Math.round(cell * 0.55);
  const rowW = maxRow * clueStep + 6;
  const colH = maxCol * clueStep + 6;
  const total = rowW + p.n * cell;
  return { cell, gx: Math.round((W - total) / 2 + rowW), gy: TOP + colH, clueStep, font: Math.max(10, Math.round(cell * 0.46)) };
}

export default function createNonogram(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let n = 8;
  let p: Puzzle = generate(n, rng);
  let L = layoutFor(p);
  let cells: number[] = [];
  let mode: 1 | 2 = 1;
  let drag: { r: number; c: number; from: number; to: number; axis: 'row' | 'col' | null; snapshot: number[] } | null = null;
  let cursor = 0;
  let keyboard = false;
  let hints = 0;
  let hinted = -1;
  let time = 0;
  let done = false;
  let doneT = 0;
  let score = 0;
  let screen: Screen = 'menu';
  let lastMode: 'quick' | 'picture' | null = null;
  let pi = 0;
  const stars: number[] = PICTURES.map(() => 0);
  let restored = false;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let mfocus = 0;
  let showMFocus = false;
  let clock = 0;
  const totalStars = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? PICTURES.length - 1 : i;
  };
  const playing = () => screen === 'quick' || screen === 'picture' || screen === 'daily';
  const inkDone = () => (screen === 'picture' ? PICTURES[pi]!.colour : '#0f766e');

  const status = () => ctx.onStatus?.(screen === 'quick' ? S.status(n) : screen === 'daily' ? S.daily : S.bookStatus(totalStars()));

  const cellAt = (x: number, y: number) => {
    const c = Math.floor((x - L.gx) / L.cell);
    const r = Math.floor((y - L.gy) / L.cell);
    return r >= 0 && r < n && c >= 0 && c < n ? { r, c } : null;
  };

  const checkWin = () => {
    if (done || !solvedBy(p, cells)) return;
    done = true;
    doneT = 0;
    if (screen === 'picture') {
      stars[pi] = Math.max(stars[pi]!, pictureStars(hints));
      writeJSON(KEY, { stars });
      status();
    } else {
      score = points(n, time, hints);
      ctx.onScore(score);
    }
    beep(ctx.settings.sound, 988, 300, 'triangle', 0.045);
    haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
  };

  /** Paint from the drag start to (r, c) along the locked axis. */
  const paintTo = (r: number, c: number) => {
    if (!drag) return;
    if (!drag.axis && (r !== drag.r || c !== drag.c)) drag.axis = Math.abs(c - drag.c) >= Math.abs(r - drag.r) ? 'row' : 'col';
    cells = [...drag.snapshot];
    const apply = (rr: number, cc: number) => {
      const i = rr * n + cc;
      if (drag!.snapshot[i] === drag!.from) cells[i] = drag!.to;
    };
    if (drag.axis === 'col') for (let k = Math.min(r, drag.r); k <= Math.max(r, drag.r); k++) apply(k, drag.c);
    else if (drag.axis === 'row') for (let k = Math.min(c, drag.c); k <= Math.max(c, drag.c); k++) apply(drag.r, k);
    else apply(drag.r, drag.c);
  };

  const toggle = (i: number, m: 1 | 2) => {
    cells[i] = cells[i] === m ? 0 : m;
    beep(ctx.settings.sound, m === 1 ? 520 : 300, 18, 'square', 0.02);
    checkWin();
  };

  const hint = () => {
    if (done) return;
    const wrong = cells.flatMap((v, i) => ((v === 1) !== p.solution[i] ? [i] : []));
    const unknown = cells.flatMap((v, i) => (v === 0 && !wrong.includes(i) ? [i] : []));
    const pool = wrong.length ? wrong : unknown;
    if (!pool.length) return;
    const i = pool[Math.floor(rng() * pool.length)]!;
    cells[i] = p.solution[i] ? 1 : 2;
    hints++;
    hinted = i;
    beep(ctx.settings.sound, 660, 60, 'triangle', 0.03);
    checkWin();
  };

  const update = (dt: number) => {
    clock += dt;
    if (!playing()) return;
    if (!done) time += dt;
    else if (screen === 'picture') {
      doneT += dt;
      if (doneT > 1.6) {
        screen = 'cleared';
        mfocus = 0;
        clock = 0;
      }
    } else {
      doneT += dt;
      if (doneT > 1.8) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(n, Math.round(time), hints));
        ctx.onGameOver(score);
      }
    }
  };

  const renderBoard = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Header.
    g.textBaseline = 'middle';
    g.font = '800 16px ui-monospace, Menlo, monospace';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    const s = Math.floor(time);
    g.fillText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 16, 24);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.hintsUsed(hints), W - 16, 24);
    g.textAlign = 'center';
    if (done) {
      g.fillStyle = palette.amber;
      g.font = '800 15px system-ui, sans-serif';
      g.fillText(screen === 'picture' ? S.itsA(S.names[PICTURES[pi]!.id] ?? '') : S.solved, W / 2, 24);
    } else if (screen !== 'quick') {
      g.fillStyle = '#5eead4';
      g.font = '700 12px system-ui, sans-serif';
      g.fillText(screen === 'daily' ? S.daily : S.pictureN(pi + 1), W / 2, 24);
    }

    const { cell, gx, gy, clueStep, font } = L;
    // Clues, dimmed once satisfied.
    g.font = `700 ${font}px ui-monospace, Menlo, monospace`;
    for (let k = 0; k < n; k++) {
      const rDone = lineDone(p.rows[k]!, row(cells, n, k));
      const cDone = lineDone(p.cols[k]!, col(cells, n, k));
      const rc = p.rows[k]!.length ? p.rows[k]! : [0];
      const cc = p.cols[k]!.length ? p.cols[k]! : [0];
      const curR = Math.floor(cursor / n) === k && keyboard;
      const curC = cursor % n === k && keyboard;
      g.textAlign = 'center';
      g.fillStyle = rDone ? 'rgba(138,155,189,0.45)' : curR ? palette.amber : palette.text;
      rc.forEach((v, j) => g.fillText(String(v), gx - 6 - (rc.length - j - 0.5) * clueStep, gy + k * cell + cell / 2 + 1));
      g.fillStyle = cDone ? 'rgba(138,155,189,0.45)' : curC ? palette.amber : palette.text;
      cc.forEach((v, j) => g.fillText(String(v), gx + k * cell + cell / 2, gy - 6 - (cc.length - j - 0.5) * clueStep));
    }
    g.textBaseline = 'alphabetic';

    // Grid.
    g.fillStyle = '#e8edf6';
    g.fillRect(gx, gy, n * cell, n * cell);
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n);
      const c = i % n;
      const x = gx + c * cell;
      const y = gy + r * cell;
      const v = done && cells[i] === 2 ? 0 : cells[i];
      if (v === 1) {
        g.fillStyle = done ? inkDone() : '#1e293b';
        g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      } else if (v === 2) {
        g.strokeStyle = '#94a3b8';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + cell * 0.3, y + cell * 0.3);
        g.lineTo(x + cell * 0.7, y + cell * 0.7);
        g.moveTo(x + cell * 0.7, y + cell * 0.3);
        g.lineTo(x + cell * 0.3, y + cell * 0.7);
        g.stroke();
      }
      if (i === hinted && !done) {
        g.strokeStyle = palette.violet;
        g.lineWidth = 2.5;
        g.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
      }
    }
    // Grid lines, heavier every five.
    for (let k = 0; k <= n; k++) {
      const heavy = k % 5 === 0 || k === n;
      g.strokeStyle = heavy ? '#475569' : '#b6c2d6';
      g.lineWidth = heavy ? 2 : 1;
      g.beginPath();
      g.moveTo(gx + k * cell, gy);
      g.lineTo(gx + k * cell, gy + n * cell);
      g.moveTo(gx, gy + k * cell);
      g.lineTo(gx + n * cell, gy + k * cell);
      g.stroke();
    }
    if (keyboard && !done) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.strokeRect(gx + (cursor % n) * cell + 1.5, gy + Math.floor(cursor / n) * cell + 1.5, cell - 3, cell - 3);
    }

    g.fillStyle = palette.muted;
    g.font = '13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(S.goal, W / 2, Math.min(BTN_Y - 14, gy + n * cell + 28));

    // Tools.
    drawButton(g, FILL_BTN, '', { state: mode === 1 ? 'selected' : 'normal', key: '1' });
    roundRectPath(g, FILL_BTN.x + 22, FILL_BTN.y + 15, 16, 16, 3);
    g.fillStyle = palette.text;
    g.fill();
    g.font = '700 15px system-ui, sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(S.fill, FILL_BTN.x + 46, FILL_BTN.y + FILL_BTN.h / 2 + 1);
    drawButton(g, CROSS_BTN, '', { state: mode === 2 ? 'selected' : 'normal', key: '2' });
    g.strokeStyle = palette.text;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(CROSS_BTN.x + 23, CROSS_BTN.y + 16);
    g.lineTo(CROSS_BTN.x + 37, CROSS_BTN.y + 30);
    g.moveTo(CROSS_BTN.x + 37, CROSS_BTN.y + 16);
    g.lineTo(CROSS_BTN.x + 23, CROSS_BTN.y + 30);
    g.stroke();
    g.fillStyle = palette.text;
    g.font = '700 15px system-ui, sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(S.cross, CROSS_BTN.x + 46, CROSS_BTN.y + CROSS_BTN.h / 2 + 1);
    drawButton(g, HINT_BTN, S.hint, { state: done ? 'disabled' : 'normal', key: '3', font: '700 15px system-ui, sans-serif' });
    g.textBaseline = 'alphabetic';
  };

  const label = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, colr: string, align: CanvasTextAlign = 'center') => {
    g.font = font;
    g.fillStyle = colr;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y);
    g.textBaseline = 'alphabetic';
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: string, colr: string, on: () => void) => {
    g.fillStyle = colr;
    roundRectPath(g, x, y, w, h, 14);
    g.fill();
    if (showMFocus && hits.length === mfocus) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.stroke();
    }
    label(g, t, x + w / 2, y + h / 2 + 1, '800 17px system-ui, sans-serif', '#fff');
    hits.push({ x, y, w, h, on });
  };
  /** A picture's thumbnail: in colour once solved, a question mark before. */
  const thumb = (g: CanvasRenderingContext2D, k: number, x: number, y: number, size: number, solved: boolean) => {
    const art = PICTURES[k]!.art;
    const c = size / art.length;
    g.fillStyle = '#e8edf6';
    g.fillRect(x, y, size, size);
    if (!solved) return label(g, '?', x + size / 2, y + size / 2 + 1, `900 ${Math.round(size * 0.5)}px Georgia, serif`, '#94a3b8');
    g.fillStyle = PICTURES[k]!.colour;
    art.forEach((line, r) => [...line].forEach((ch, cc) => ch === '#' && g.fillRect(x + cc * c, y + r * c, c + 0.3, c + 0.3)));
  };
  const renderMenu = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    // The heart filling in, row by row.
    const rows = ctx.settings.reducedMotion ? 5 : Math.min(5, Math.floor(clock * 2.5) % 8);
    const art = PICTURES[0]!.art;
    g.fillStyle = '#e8edf6';
    g.fillRect(W / 2 - 60, 50, 120, 120);
    g.fillStyle = PICTURES[0]!.colour;
    art.forEach((line, r) => r < rows && [...line].forEach((ch, c) => ch === '#' && g.fillRect(W / 2 - 60 + c * 24 + 1, 50 + r * 24 + 1, 22, 22)));
    label(g, S.title, W / 2, 220, '900 32px Georgia, serif', '#ccfbf1');
    button(g, 50, 256, W - 100, 56, S.book(totalStars(), PICTURES.length * 3), '#0f766e', openMap);
    label(g, S.bookHint, W / 2, 326, '600 12px system-ui, sans-serif', '#99f6e4');
    button(g, 50, 350, W - 100, 52, S.quick, '#334155', startQuick);
    label(g, S.quickHint, W / 2, 416, '600 12px system-ui, sans-serif', '#cbd5e1');
  };
  const renderMap = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    label(g, S.bookTitle, W / 2, 24, '900 22px Georgia, serif', '#ccfbf1');
    label(g, `★ ${totalStars()} / ${PICTURES.length * 3}`, W / 2, 46, '800 13px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let sec = 0; sec < 3; sec++) {
      const y0 = 60 + sec * 150;
      label(g, ['5×5', '8×8', '10×10'][sec]!, 22, y0 + 8, '800 12px system-ui, sans-serif', '#5eead4', 'left');
      for (let j = 0; j < 8; j++) {
        const k = sec * 8 + j;
        const x = 22 + (j % 4) * 82;
        const y = y0 + 18 + Math.floor(j / 4) * 64;
        const can = k <= top;
        g.fillStyle = can ? '#1e293b' : 'rgba(255,255,255,0.05)';
        roundRectPath(g, x, y, 74, 58, 10);
        g.fill();
        if (showMFocus && hits.length === mfocus) {
          g.strokeStyle = palette.amber;
          g.lineWidth = 3;
          g.stroke();
        }
        if (can) {
          thumb(g, k, x + 6, y + 6, 36, stars[k]! > 0);
          for (let t = 0; t < 3; t++) label(g, '★', x + 56, y + 13 + t * 15, '900 11px system-ui, sans-serif', t < stars[k]! ? '#fde047' : 'rgba(255,255,255,0.18)');
        } else label(g, '🔒', x + 37, y + 30, '16px system-ui, sans-serif', '#fff');
        hits.push({ x, y, w: 74, h: 58, off: !can, on: () => startPicture(k) });
      }
    }
    button(g, 120, H - 40, W - 240, 32, S.back, '#334155', () => {
      screen = 'menu';
      mfocus = 0;
    });
  };
  const renderCleared = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const pop = ctx.settings.reducedMotion ? 1 : Math.min(1, clock * 2);
    const size = 150 * (0.7 + 0.3 * pop);
    thumb(g, pi, W / 2 - size / 2, 110 - size / 2 + 40, size, true);
    label(g, S.itsA(S.names[PICTURES[pi]!.id] ?? ''), W / 2, 250, '900 28px Georgia, serif', '#ccfbf1');
    const st = pictureStars(hints);
    for (let k = 0; k < 3; k++) label(g, '★', W / 2 + (k - 1) * 46, 294, '900 36px system-ui, sans-serif', k < st ? '#fde047' : 'rgba(255,255,255,0.2)');
    label(g, `${Math.floor(time / 60)}:${String(Math.floor(time) % 60).padStart(2, '0')} · ${S.hintsUsed(hints)}`, W / 2, 330, '700 14px system-ui, sans-serif', '#cbd5e1');
    if (pi + 1 < PICTURES.length) button(g, 70, 356, W - 140, 48, S.next, '#16a34a', () => startPicture(pi + 1));
    else button(g, 70, 356, W - 140, 48, S.again, '#16a34a', () => startPicture(pi));
    button(g, 70, 416, W - 140, 42, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'cleared') renderCleared(g);
    else renderBoard(g);
  };

  const loop = createLoop(update, render);

  const begin = (puzzle: Puzzle) => {
    p = puzzle;
    n = p.n;
    L = layoutFor(p);
    cells = new Array<number>(n * n).fill(0);
    mode = 1;
    drag = null;
    cursor = 0;
    hints = 0;
    hinted = -1;
    time = 0;
    done = false;
    doneT = 0;
    score = 0;
    ctx.onScore(0);
    status();
  };
  const startQuick = () => {
    lastMode = 'quick';
    screen = 'quick';
    let size = Number(ctx.variant()) || 8;
    if (![5, 8, 10].includes(size)) size = 8;
    begin(generate(size, rng));
  };
  const startPicture = (k: number) => {
    lastMode = 'picture';
    screen = 'picture';
    pi = k;
    begin(pictureBook(k));
  };
  const openMap = () => {
    lastMode = 'picture';
    screen = 'map';
    mfocus = unlocked();
    status();
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    showMFocus = false;
    keyboard = false;
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < PICTURES.length && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    if (ctx.daily) {
      // The daily grid: the same 8×8 for everyone today.
      screen = 'daily';
      begin(generate(8, dailyRng(ctx.daily, 'nonogram')));
    } else if (lastMode === 'quick') startQuick();
    else if (lastMode === 'picture') openMap();
    else {
      screen = 'menu';
      mfocus = 0;
      ctx.onScore(0);
      status();
    }
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    Object.assign(window, { __nonogram: () => ({ p, cells, stars, startPicture, startQuick }) });
  }

  return {
    start: () => loop.start(),
    pause() {
      drag = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running) return;
      if (!playing()) {
        if (a.type === 'pointer') {
          if (a.phase !== 'down') return;
          showMFocus = false;
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (a.type === 'direction' && a.pressed) {
          showMFocus = true;
          const k = Math.max(1, hits.length);
          mfocus = (mfocus + (a.dir === 'up' || a.dir === 'left' ? k - 1 : 1)) % k;
        } else if (a.type === 'primary') {
          showMFocus = true;
          const h = hits[Math.min(Math.max(0, mfocus), hits.length - 1)];
          if (h && !h.off) h.on();
        }
        return;
      }
      if (done) return;
      if (a.type === 'pointer') {
        if (a.phase === 'down') {
          keyboard = false;
          if (hit(FILL_BTN, a.x, a.y)) return void (mode = 1);
          if (hit(CROSS_BTN, a.x, a.y)) return void (mode = 2);
          if (hit(HINT_BTN, a.x, a.y)) return hint();
          const at = cellAt(a.x, a.y);
          if (!at) return;
          const i = at.r * n + at.c;
          const from = cells[i]!;
          drag = { r: at.r, c: at.c, from, to: from === mode ? 0 : mode, axis: null, snapshot: [...cells] };
          hinted = -1;
          paintTo(at.r, at.c);
          beep(ctx.settings.sound, mode === 1 ? 520 : 300, 18, 'square', 0.02);
        } else if (a.phase === 'move' && drag) {
          // Clamp to the grid so dragging past the edge still paints to it.
          const c = Math.max(0, Math.min(n - 1, Math.floor((a.x - L.gx) / L.cell)));
          const r = Math.max(0, Math.min(n - 1, Math.floor((a.y - L.gy) / L.cell)));
          paintTo(r, c);
        } else if (a.phase === 'up' && drag) {
          drag = null;
          checkWin();
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[a.dir];
        const r = (Math.floor(cursor / n) + d[0]! + n) % n;
        const c = ((cursor % n) + d[1]! + n) % n;
        cursor = r * n + c;
      } else if (a.type === 'primary') {
        if (keyboard) toggle(cursor, mode);
        keyboard = true;
      } else if (a.type === 'digit') {
        keyboard = true;
        if (a.value === 1) toggle(cursor, 1);
        else if (a.value === 2) toggle(cursor, 2);
        else if (a.value === 3) hint();
      }
    },
    dispose: () => loop.stop(),
  };
}
