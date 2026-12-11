import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { makePuzzle, missing } from './logic';
import { STRINGS } from './strings';

const FLOWER = ['🌷', '🌻', '🍄'];

function garden(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level, i);
  const { n } = p;
  let mine = p.whole.map((v, c) => (p.given[c] ? v : -1));
  const told = new Set<number>();
  let hand = 0;
  const u = Math.min(340 / n, 60);
  const x0 = (W - u * n) / 2;
  const y0 = 108 + (344 - u * n) / 2;

  const done = () => {
    const wrong = mine.filter((v, c) => v >= 0 && v !== p.whole[c]).length;
    if (wrong) return mark(false, S.wrong(wrong));
    const left = missing(p).filter((c) => mine[c]! < 0).length;
    if (left) return mark(false, S.more(left));
    mark(true);
  };
  return {
    render(ui) {
      const { g } = ui;
      ui.text(S.say, W / 2, 90, 17, '#fff', 'center', W - 24, 800);
      ui.box(x0 - 6, y0 - 6, u * n + 12, u * n + 12, 10, '#78350f');
      for (let c = 0; c < n * n; c++) {
        const x = x0 + (c % n) * u;
        const y = y0 + Math.floor(c / n) * u;
        ui.box(x + 1, y + 1, u - 2, u - 2, 5, p.given[c] ? '#65a30d' : told.has(c) ? '#eab308' : '#a3764a');
        if (mine[c]! >= 0) ui.text(FLOWER[mine[c]!]!, x + u / 2, y + u / 2, u * 0.6);
        if (!p.given[c])
          ui.hot(x, y, u, u, () => {
            if (told.has(c)) return;
            mine[c] = mine[c] === hand ? -1 : hand;
            env.beep(mine[c]! >= 0 ? 520 : 320, 40);
          });
      }
      const line = (ax: number, ay: number, bx: number, by: number) => {
        g.strokeStyle = '#7dd3fc';
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke();
      };
      const s = u * n;
      if (p.mirror === 'up' || p.mirror === 'both') line(x0 + s / 2, y0 - 8, x0 + s / 2, y0 + s + 8);
      if (p.mirror === 'across' || p.mirror === 'both') line(x0 - 8, y0 + s / 2, x0 + s + 8, y0 + s / 2);
      if (p.mirror === 'slant') line(x0 - 4, y0 - 4, x0 + s + 4, y0 + s + 4);
      const many = p.kinds > 1;
      if (many) for (let k = 0; k < p.kinds; k++) ui.btn(12 + k * 62, 482, 56, 56, FLOWER[k]!, () => (hand = k), { fill: hand === k ? '#0ea5e9' : undefined, size: 28 });
      const x = many ? 18 + p.kinds * 62 : 80;
      ui.btn(x, 482, many ? W - x - 12 : 200, 56, S.done, done, { fill: '#16a34a', size: 20 });
    },
    restart() {
      mine = p.whole.map((v, c) => (p.given[c] || told.has(c) ? v : -1));
    },
    hint() {
      const c = missing(p).find((q) => mine[q] !== p.whole[q]);
      const bad = mine.findIndex((v, q) => v >= 0 && v !== p.whole[q]);
      if (bad >= 0) mine[bad] = p.whole[bad]!;
      else if (c !== undefined) mine[c] = p.whole[c]!;
      else return false;
      if (bad < 0 || p.whole[bad]! >= 0) told.add(bad >= 0 ? bad : c!);
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'mirror-garden',
  theme: { bg: '#3f6212', panel: '#4d7c0f', accent: '#7dd3fc', ink: '#f7fee7' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, 3, (i, mark) => garden(env, i, mark)),
};
