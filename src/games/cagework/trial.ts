import type { IqSpec, Trial, TrialEnv } from '../shared/iq/engine';
import { createGrid, type GridSkin } from '../shared/iq/grid';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { makePuzzle, makes } from './logic';
import { STRINGS } from './strings';

const TINT = ['#fae8ff', '#fef3c7', '#dbeafe', '#dcfce7', '#ffe4e6', '#e0e7ff'];

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const { n } = p;
  const given = p.answer.map(() => 0);
  const cageAt: number[] = [];
  p.cages.forEach((c, k) => {
    for (const i of c.cells) cageAt[i] = k;
    if (!c.op) given[c.cells[0]!] = c.target;
  });
  // Colour the cages so that neighbours differ.
  const tint: number[] = [];
  p.cages.forEach((c, k) => {
    const near = new Set(c.cells.flatMap((i) => [i - 1, i + 1, i - n, i + n].filter((q) => q >= 0 && q < n * n).map((q) => tint[cageAt[q]!])));
    tint[k] = TINT.findIndex((_, t) => !near.has(t));
    if (tint[k]! < 0) tint[k] = k % TINT.length;
  });
  const grid = createGrid(env, n, p.answer, given, () => S.why);
  const u = Math.floor(Math.min(76, 340 / n));
  const x0 = (W - n * u) / 2;
  const y0 = 60 + (380 - n * u) / 2;

  const cell: GridSkin['cell'] = (ui, x, y, _u, i) => {
    const { g } = ui;
    const k = cageAt[i]!;
    const c = p.cages[k]!;
    const v = c.cells.map((q) => grid.grid[q]!);
    const bad = c.op && v.every(Boolean) && !makes(c, v);
    g.fillStyle = bad ? '#fecaca' : TINT[tint[k]!]!;
    g.fillRect(x, y, u, u);
    g.strokeStyle = 'rgba(88,28,135,0.2)';
    g.lineWidth = 1;
    g.strokeRect(x, y, u, u);
    g.strokeStyle = '#581c87';
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    const wall = (q: number, edge: boolean, ax: number, ay: number, bx: number, by: number) => {
      if (!edge && cageAt[q] === k) return;
      g.moveTo(ax, ay);
      g.lineTo(bx, by);
    };
    wall(i - 1, i % n === 0, x, y, x, y + u);
    wall(i + 1, i % n === n - 1, x + u, y, x + u, y + u);
    wall(i - n, i < n, x, y, x + u, y);
    wall(i + n, i >= n * n - n, x, y + u, x + u, y + u);
    g.stroke();
    if (c.op && c.cells[0] === i) ui.text(`${c.target}${c.hidden ? '' : c.op}`, x + 6, y + 13, Math.min(16, u * 0.26), '#581c87', 'left', undefined, 800);
  };
  return {
    input: grid.input,
    hint: grid.hint,
    restart: grid.restart,
    result: grid.result,
    render: (ui) => grid.render(ui, { x: x0, y: y0, u, accent: '#e879f9', ink: '#1e1b4b', value: '#6d28d9', note: '#7e22ce', cell, at: () => 0.62 }),
  };
}

export const spec: IqSpec = {
  id: 'cagework',
  theme: { bg: '#2b1840', panel: '#4a2a6b', accent: '#e879f9', ink: '#fae8ff' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
