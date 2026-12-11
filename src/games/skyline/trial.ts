import type { IqSpec, Trial, TrialEnv } from '../shared/iq/engine';
import { createGrid, type GridSkin } from '../shared/iq/grid';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { makePuzzle, seen, sight } from './logic';
import { STRINGS } from './strings';

const ROOF = ['#7dd3fc', '#5eead4', '#a3e635', '#fde047', '#fb923c', '#fb7185'];
const WALL = ['#38759b', '#2f8577', '#5f8a17', '#a68b16', '#b45a1c', '#a83a50'];

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const { n } = p;
  const grid = createGrid(env, n, p.answer, p.given, () => S.why);
  const u = Math.floor(Math.min(62, 300 / n));
  const x0 = (W - n * u) / 2;
  const y0 = 92 + (330 - n * u) / 2;
  const rise = u * 0.055;

  const cell: GridSkin['cell'] = (ui: Ui, x, y, _u, _i, v) => {
    // Streets, then the tower: taller ones stand further up off the ground.
    ui.box(x, y, u, u, 0, '#1b3553', '#12263f', 2);
    if (!v) return;
    const { g } = ui;
    const lift = v * rise;
    g.fillStyle = WALL[v - 1]!;
    g.fillRect(x + 7, y + 10 - lift + (u - 16), u - 14, lift);
    g.fillStyle = 'rgba(254,249,195,0.55)';
    for (let w = 0; w < v; w++) for (let k = 0; k < 3; k++) g.fillRect(x + 11 + k * ((u - 22) / 3), y + u - 8 - w * rise, 4, 2);
    ui.box(x + 7, y + 10 - lift, u - 14, u - 16, 5, ROOF[v - 1], WALL[v - 1], 2);
  };
  return {
    input: grid.input,
    hint: grid.hint,
    restart: grid.restart,
    result: grid.result,
    render(ui) {
      p.clues.forEach((c, k) => {
        if (!c) return;
        const line = sight(n, k).map((i) => grid.grid[i]!);
        const full = line.every(Boolean);
        const ok = full && seen(line) === c;
        const side = Math.floor(k / n);
        const at = (k % n) * u + u / 2;
        const x = side === 0 || side === 2 ? x0 + at : side === 1 ? x0 + n * u + 16 : x0 - 16;
        const y = side === 1 || side === 3 ? y0 + at : side === 0 ? y0 - 18 : y0 + n * u + 16;
        ui.text(String(c), x, y, 19, ok ? '#4ade80' : full ? '#f87171' : '#e0f2fe', 'center', undefined, 900);
      });
      grid.render(ui, { x: x0, y: y0, u, accent: '#7dd3fc', ink: '#0f172a', value: '#0f172a', note: '#cbd5e1', cell, at: (v) => 0.54 - v * 0.055 });
    },
  };
}

export const spec: IqSpec = {
  id: 'skyline',
  theme: { bg: '#12263f', panel: '#1e3a5c', accent: '#7dd3fc', ink: '#e0f2fe' },
  words: (l) => pickStrings(STRINGS, l),
  make,
  backdrop(g) {
    const s = g.createLinearGradient(0, 0, 0, 640);
    s.addColorStop(0, '#0d1d36');
    s.addColorStop(1, '#2b3f63');
    g.fillStyle = s;
    g.fillRect(0, 0, W, 640);
  },
};
