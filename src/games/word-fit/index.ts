import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { dailyRng } from '../shared/daily';
import { toDifficulty } from '../shared/difficulty';
import { createTapper, hit, type Btn } from '../shared/ui';
import { unpack } from '../daily-five/logic';
import { cellsOf, createFitState, letters, makeLayout, placeWord, removeWord, slotsAt, usedWords, type FitState } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 600;
const GRID = { x: 8, y: 8, w: W - 16, h: 344 };
const CHIPS_Y = 384;
const CHIP_H = 36;

let cached: Promise<string[]> | null = null;
const loadWords = () =>
  (cached ??= Promise.all([import('../shared/words-en5'), import('../shared/words-en4')]).then(([f5, f4]) => [...unpack(f5.ANSWERS), ...unpack(f4.COMMON, 4)]));

const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export default function createWordFit(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let pool: string[] | null = null;
  let s: FitState | null = null;
  /** Selected slot, and a word picked before a slot. */
  let sel = -1;
  let picked = -1;
  let cursor = { r: 0, c: 0 };
  let keyboard = false;
  /** Keyboard focus is on the word list (else the grid). */
  let inList = false;
  let listFocus = 0;
  let msg = '';
  let msgT = 0;
  let flash = { slot: -1, t: 0 };
  let endT = -1;
  const tapper = createTapper(14);

  const build = (words: string[]) => {
    const d = ctx.daily ? 'normal' : toDifficulty(ctx.variant());
    const rng = ctx.daily ? dailyRng(ctx.daily, 'word-fit') : createRng();
    return createFitState(makeLayout(words, rng, d), d);
  };

  const geom = () => {
    const l = s!.layout;
    const cell = Math.min(40, Math.floor(Math.min(GRID.w / l.cols, GRID.h / l.rows)));
    return { cell, x0: GRID.x + (GRID.w - cell * l.cols) / 2, y0: GRID.y + (GRID.h - cell * l.rows) / 2 };
  };

  const chips = (): (Btn & { i: number })[] => {
    if (!s) return [];
    const out: (Btn & { i: number })[] = [];
    let x = 10;
    let y = CHIPS_Y;
    s.words.forEach((w, i) => {
      const cw = w.length * 14 + 22;
      if (x + cw > W - 10) {
        x = 10;
        y += CHIP_H + 8;
      }
      out.push({ x, y, w: cw, h: CHIP_H, i });
      x += cw + 8;
    });
    // Centre each row.
    const rows = new Map<number, (Btn & { i: number })[]>();
    for (const c of out) rows.set(c.y, [...(rows.get(c.y) ?? []), c]);
    for (const row of rows.values()) {
      const last = row[row.length - 1]!;
      const shift = (W - (last.x + last.w) - 10) / 2;
      for (const c of row) c.x += shift;
    }
    return out;
  };

  const status = () => {
    if (!s) return;
    const done = s.placed.filter((p) => p !== -1).length;
    ctx.onStatus?.(S.status(done, s.placed.length, fmt(s.time)));
  };
  const say = (t: string) => {
    msg = t;
    msgT = 1.5;
  };

  const tryPlace = (slot: number, w: number) => {
    if (!s) return;
    const res = placeWord(s, slot, w);
    const sound = ctx.settings.sound;
    if (!res.ok) {
      if (res.reason === 'over') return;
      say(S.errors[res.reason]);
      beep(sound, 170, 110, 'sawtooth', 0.04);
      haptic(ctx.settings.vibration, 35);
      return;
    }
    picked = -1;
    flash = { slot, t: 0 };
    beep(sound, 600, 60, 'triangle', 0.045);
    status();
    if (res.won) {
      sel = -1;
      inList = false;
      ctx.onScore(s.score);
      say(S.solved);
      beep(sound, 988, 260, 'triangle');
      haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
      endT = 0;
      return;
    }
    // Move on to the next empty slot.
    const next = s.placed.findIndex((p, k) => p === -1 && k !== slot);
    sel = next;
    if (inList) listFocus = firstCandidate();
  };

  const firstCandidate = () => {
    if (!s || sel < 0) return 0;
    const len = s.layout.slots[sel]!.word.length;
    const used = usedWords(s);
    const k = s.words.findIndex((w, i) => w.length === len && !used.has(i));
    return k < 0 ? Math.max(0, s.words.findIndex((w) => w.length === len)) : k;
  };

  /** Choose a slot through a cell; a second tap switches between across and down. */
  const selectCell = (r: number, c: number) => {
    if (!s) return;
    const here = slotsAt(s, r, c);
    if (!here.length) return;
    if (picked >= 0) {
      const len = s.words[picked]!.length;
      const fit = here.filter((i) => s!.layout.slots[i]!.word.length === len && s!.placed[i] !== -2);
      if (fit.length) {
        tryPlace(fit.includes(sel) ? sel : fit[0]!, picked);
        return;
      }
    }
    if (here.includes(sel)) {
      if (here.length > 1) sel = here.find((i) => i !== sel)!;
      else if (removeWord(s, sel)) {
        beep(ctx.settings.sound, 300, 50, 'triangle', 0.04);
        status();
      }
    } else sel = here.find((i) => s!.layout.slots[i]!.dir === 'across') ?? here[0]!;
    beep(ctx.settings.sound, 480, 20, 'square', 0.02);
  };

  const chooseWord = (w: number) => {
    if (!s) return;
    if (sel >= 0 && s.placed[sel] !== -2) tryPlace(sel, w);
    else {
      picked = picked === w ? -1 : w;
      beep(ctx.settings.sound, 480, 20, 'square', 0.02);
    }
  };

  const update = (dt: number) => {
    if (!s) return;
    if (msgT > 0) msgT -= dt;
    if (flash.slot >= 0) {
      flash.t += dt;
      if (flash.t > 0.5) flash.slot = -1;
    }
    if (!s.won) {
      const before = Math.floor(s.time);
      s.time += dt;
      if (Math.floor(s.time) !== before) status();
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.6) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(S.share(fmt(s.time), s.layout.slots.length));
        ctx.onGameOver(s.score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    if (!s) {
      g.fillStyle = palette.muted;
      g.font = '600 15px system-ui, sans-serif';
      g.fillText(S.loading, W / 2, H / 3);
      return;
    }
    const { cell, x0, y0 } = geom();
    const shown = letters(s);
    const selCells = sel >= 0 ? cellsOf(s.layout.slots[sel]!, s.layout.slots[sel]!.word.length) : [];
    const flashCells = flash.slot >= 0 ? cellsOf(s.layout.slots[flash.slot]!, s.layout.slots[flash.slot]!.word.length) : [];
    const starter = s.placed.indexOf(-2);
    const starterCells = cellsOf(s.layout.slots[starter]!, s.layout.slots[starter]!.word.length);
    const has = (list: [number, number][], r: number, c: number) => list.some(([a, b]) => a === r && b === c);
    const all = new Set(s.layout.slots.flatMap((sl) => cellsOf(sl, sl.word.length).map(([r, c]) => `${r},${c}`)));

    for (const k of all) {
      const [r, c] = k.split(',').map(Number) as [number, number];
      const x = x0 + c * cell;
      const y = y0 + r * cell;
      const inSel = has(selCells, r, c);
      g.fillStyle = inSel ? '#fde68a' : s.won ? '#ccfbf1' : '#e8edf7';
      if (has(flashCells, r, c) && !ctx.settings.reducedMotion) g.fillStyle = '#99f6e4';
      g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      const ch = shown.get(k);
      if (ch) {
        g.fillStyle = has(starterCells, r, c) ? '#0f766e' : '#0f172a';
        g.font = `800 ${Math.round(cell * 0.56)}px system-ui, sans-serif`;
        g.textBaseline = 'middle';
        g.fillText(ch, x + cell / 2, y + cell / 2 + 1);
        g.textBaseline = 'alphabetic';
      }
      if (keyboard && !inList && cursor.r === r && cursor.c === c) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        g.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
      }
    }
    if (keyboard && !inList && !all.has(`${cursor.r},${cursor.c}`)) {
      g.strokeStyle = 'rgba(251,191,36,0.6)';
      g.lineWidth = 2;
      g.strokeRect(x0 + cursor.c * cell + 2, y0 + cursor.r * cell + 2, cell - 4, cell - 4);
    }

    // Prompt line.
    g.font = '600 13px system-ui, sans-serif';
    if (msgT > 0) {
      g.fillStyle = s.won ? palette.amber : palette.red;
      g.font = s.won ? '800 16px system-ui, sans-serif' : '600 13px system-ui, sans-serif';
      g.fillText(msg, W / 2, CHIPS_Y - 12);
    } else {
      g.fillStyle = palette.muted;
      const len = sel >= 0 ? s.layout.slots[sel]!.word.length : picked >= 0 ? s.words[picked]!.length : 0;
      g.fillText(sel >= 0 ? S.pickWord(len) : picked >= 0 ? S.pickSlot(len) : S.hint, W / 2, CHIPS_Y - 12);
    }

    // Word chips.
    const used = usedWords(s);
    const wantLen = sel >= 0 ? s.layout.slots[sel]!.word.length : 0;
    for (const ch of chips()) {
      const w = s.words[ch.i]!;
      const isUsed = used.has(ch.i);
      const fits = !wantLen || w.length === wantLen;
      g.globalAlpha = fits ? 1 : 0.35;
      g.fillStyle = picked === ch.i ? '#134e4a' : isUsed ? '#101c3a' : palette.panel;
      roundRectPath(g, ch.x, ch.y, ch.w, ch.h, 10);
      g.fill();
      g.strokeStyle = picked === ch.i ? palette.cyan : wantLen && fits && !isUsed ? palette.cyan : 'rgba(138,155,189,0.35)';
      g.lineWidth = picked === ch.i ? 2.5 : 1.5;
      g.stroke();
      if (keyboard && inList && listFocus === ch.i) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        roundRectPath(g, ch.x - 3, ch.y - 3, ch.w + 6, ch.h + 6, 12);
        g.stroke();
      }
      g.fillStyle = isUsed ? '#5b6b8f' : palette.text;
      g.font = '700 15px ui-monospace, Menlo, monospace';
      g.textBaseline = 'middle';
      g.fillText(isUsed ? `✓${w}` : w, ch.x + ch.w / 2, ch.y + ch.h / 2 + 1);
      g.textBaseline = 'alphabetic';
      g.globalAlpha = 1;
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = pool ? build(pool) : null;
    sel = -1;
    picked = -1;
    inList = false;
    listFocus = 0;
    msgT = 0;
    flash = { slot: -1, t: 0 };
    endT = -1;
    cursor = { r: 0, c: 0 };
    if (s) cursor = { r: s.layout.slots[0]!.r, c: s.layout.slots[0]!.c };
    tapper.cancel();
    ctx.onScore(0);
    status();
    render();
  };
  reset();
  void loadWords().then((words) => {
    pool = words;
    if (!s) {
      s = build(words);
      cursor = { r: s.layout.slots[0]!.r, c: s.layout.slots[0]!.c };
      status();
    }
    render();
  });

  if (import.meta.env.DEV) {
    (window as unknown as { __fitState?: () => FitState | null }).__fitState = () => s;
  }

  const busy = () => !s || s.won || endT >= 0;

  return {
    start: () => loop.start(),
    pause() {
      tapper.cancel();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (busy()) return;
      const st = s!;
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        keyboard = false;
        const { x, y } = tap.down;
        const chip = chips().find((c) => hit(c, x, y));
        if (chip) return chooseWord(chip.i);
        const { cell, x0, y0 } = geom();
        const r = Math.floor((y - y0) / cell);
        const c = Math.floor((x - x0) / cell);
        if (r >= 0 && c >= 0 && r < st.layout.rows && c < st.layout.cols && slotsAt(st, r, c).length) selectCell(r, c);
        else {
          sel = -1;
          picked = -1;
        }
        return;
      }
      if (a.type === 'direction') {
        if (!a.pressed) return;
        keyboard = true;
        if (inList) {
          const list = chips();
          if (a.dir === 'up' || a.dir === 'down') {
            const cur = list[listFocus];
            const rowYs = [...new Set(list.map((c) => c.y))];
            const ri = rowYs.indexOf(cur?.y ?? CHIPS_Y) + (a.dir === 'down' ? 1 : -1);
            if (ri < 0) {
              inList = false;
              return;
            }
            const row = list.filter((c) => c.y === rowYs[Math.min(ri, rowYs.length - 1)]);
            const cx = (cur?.x ?? 0) + (cur?.w ?? 0) / 2;
            listFocus = row.reduce((b, c) => (Math.abs(c.x + c.w / 2 - cx) < Math.abs(b.x + b.w / 2 - cx) ? c : b)).i;
          } else listFocus = (listFocus + (a.dir === 'left' ? -1 : 1) + st.words.length) % st.words.length;
          return;
        }
        const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[a.dir];
        cursor = { r: (cursor.r + d[0]! + st.layout.rows) % st.layout.rows, c: (cursor.c + d[1]! + st.layout.cols) % st.layout.cols };
        return;
      }
      if (a.type === 'primary') {
        if (!keyboard) {
          keyboard = true;
          return;
        }
        if (inList) {
          chooseWord(listFocus);
          return;
        }
        if (!slotsAt(st, cursor.r, cursor.c).length) return;
        const before = sel;
        selectCell(cursor.r, cursor.c);
        // Choosing a slot moves focus to the word list.
        if (sel >= 0 && (sel !== before || slotsAt(st, cursor.r, cursor.c).length > 1)) {
          inList = true;
          listFocus = firstCandidate();
        }
        return;
      }
      if (a.type === 'digit' && a.value === 0) {
        keyboard = true;
        if (inList) inList = false;
        else if (sel >= 0 && removeWord(st, sel)) status();
        else {
          sel = -1;
          picked = -1;
        }
      }
    },
    dispose: () => loop.stop(),
  };
}
