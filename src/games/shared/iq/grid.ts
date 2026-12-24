import type { InputAction } from '../contract';
import { pickStrings } from '../i18n';
import type { TrialEnv, Verdict } from './engine';
import { W, type Ui } from './ui';

/** The playing side of a number-grid puzzle: picking cells, a number pad, notes and checking. */

const en = { check: 'Check', notes: '✎ Notes', left: (n: number) => (n === 1 ? '1 check left' : `${n} checks left`), full: 'Fill every square first', wrong: (n: number) => (n === 1 ? '1 square is wrong' : `${n} squares are wrong`) };
const es: typeof en = { check: 'Comprobar', notes: '✎ Notas', left: (n) => (n === 1 ? 'Queda 1 intento' : `Quedan ${n} intentos`), full: 'Primero llena todas las casillas', wrong: (n) => (n === 1 ? 'Hay 1 casilla mal' : `Hay ${n} casillas mal`) };
const zh: typeof en = { check: '检查', notes: '✎ 笔记', left: (n) => `还可检查 ${n} 次`, full: '先把每一格填满', wrong: (n) => `有 ${n} 格不对` };
const STRINGS = { en, es, zh };

export interface GridSkin {
  x: number;
  y: number;
  /** Cell size. */
  u: number;
  accent: string;
  /** Colours of given numbers, the player's numbers, and pencil notes. */
  ink: string;
  value: string;
  note: string;
  /** Paint a cell's background; the value is 0 when empty. */
  cell(ui: Ui, x: number, y: number, u: number, i: number, v: number): void;
  /** Where in the cell the number goes, as a share of its height. */
  at?: (v: number) => number;
}
export function createGrid(env: TrialEnv, n: number, answer: number[], given: number[], why: () => string) {
  const S = pickStrings(STRINGS, env.locale);
  const grid = [...given];
  const notes = grid.map(() => 0);
  const fixed = given.map(Boolean);
  let sel = fixed.indexOf(false);
  let noting = false;
  let wrong = 0;
  let note = '';
  let bad: number[] = [];
  let verdict: Verdict | null = null;

  const put = (v: number) => {
    if (sel < 0 || fixed[sel]) return;
    note = '';
    bad = [];
    env.beep(380 + v * 50, 30);
    if (noting && v) {
      notes[sel]! ^= 1 << v;
      grid[sel] = 0;
      return;
    }
    grid[sel] = grid[sel] === v ? 0 : v;
    if (!grid[sel]) return;
    // Cross this number off the notes in the same row and column.
    const s = sel;
    notes.forEach((_, i) => {
      if (Math.floor(i / n) === Math.floor(s / n) || i % n === s % n) notes[i]! &= ~(1 << v);
    });
  };
  const check = () => {
    if (grid.some((v) => !v)) {
      note = S.full;
      return;
    }
    const miss = grid.flatMap((v, i) => (v === answer[i] ? [] : [i]));
    if (!miss.length) {
      verdict = { stars: 3 - wrong, why: why() };
      return;
    }
    wrong++;
    note = S.wrong(miss.length);
    env.beep(180, 160);
    if (wrong >= 3) {
      grid.splice(0, grid.length, ...answer);
      bad = miss;
      verdict = { stars: 0, why: why() };
    }
  };
  return {
    grid,
    result: () => verdict,
    hint(): boolean {
      const i = sel >= 0 && !fixed[sel] && grid[sel] !== answer[sel] ? sel : grid.findIndex((v, k) => v !== answer[k]);
      if (i < 0) return false;
      grid[i] = answer[i]!;
      fixed[i] = true;
      bad = [];
      return true;
    },
    restart() {
      grid.forEach((_, i) => {
        if (!fixed[i]) grid[i] = 0;
        notes[i] = 0;
      });
      bad = [];
      note = '';
    },
    /** Number keys go to the grid; everything else to the buttons. */
    input(a: InputAction): boolean {
      if (a.type !== 'digit') return false;
      if (a.value === 0) put(grid[sel] ?? 0);
      else if (a.value <= n) put(a.value);
      return true;
    },
    render(ui: Ui, k: GridSkin) {
      const { u } = k;
      for (let i = 0; i < n * n; i++) {
        const x = k.x + (i % n) * u;
        const y = k.y + Math.floor(i / n) * u;
        k.cell(ui, x, y, u, i, grid[i]!);
        const at = y + u * (k.at?.(grid[i]!) ?? 0.54);
        if (grid[i]) ui.text(String(grid[i]), x + u / 2, at, u * 0.46, bad.includes(i) ? '#dc2626' : fixed[i] ? k.ink : k.value, 'center', undefined, fixed[i] ? 900 : 700);
        else
          for (let v = 1; v <= n; v++)
            if (notes[i]! & (1 << v)) ui.text(String(v), x + u * (0.24 + ((v - 1) % 3) * 0.26), at - u * 0.12 + Math.floor((v - 1) / 3) * u * 0.28, u * 0.22, k.note, 'center', undefined, 600);
        if (i === sel) ui.box(x + 2, y + 2, u - 4, u - 4, 5, undefined, k.accent, 3);
        ui.hot(x, y, u, u, () => (sel = i));
      }
      ui.text(note || S.left(3 - wrong), W / 2, 466, 12, note ? '#fca5a5' : '#cbd5e1');
      const pw = (W - 20) / n;
      for (let v = 1; v <= n; v++) ui.btn(10 + (v - 1) * pw + 2, 478, pw - 4, 48, String(v), () => put(v), { size: 22, fill: noting ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.18)' });
      ui.btn(12, 534, 130, 46, S.notes, () => (noting = !noting), { fill: noting ? k.accent : undefined, ink: noting ? '#0b1020' : '#fff' });
      ui.btn(150, 534, W - 162, 46, S.check, check, { fill: k.accent, ink: '#0b1020', size: 16 });
    },
  };
}
