import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { fits, makePuzzle, same, where, type Rule } from './logic';
import { STRINGS } from './strings';

const COLS = ['#f472b6', '#38bdf8'];
/** Where numbers rest in each part: middle, across and down. */
const SPOTS = [
  [-22, -34],
  [22, -34],
  [-22, 6],
  [22, 6],
  [-22, 46],
  [22, 46],
  [0, 76],
] as const;

function ring(ui: Ui, x: number, y: number, r: number, col: string): void {
  const { g } = ui;
  g.fillStyle = `${col}44`;
  g.strokeStyle = col;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();
}

function sort(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level, i);
  const two = p.rules.length === 2;
  let at = 0;
  let lit = -1;
  const placed: number[] = [];
  const gone = new Set<Rule>();
  let over = false;

  const put = (w: number) => {
    if (over) return;
    const v = p.numbers[at]!;
    const right = where(p.rules, v);
    if (w !== right) {
      const k = p.rules.findIndex((_, q) => ((w ^ right) >> q) & 1);
      return mark(false, S.is(v, p.rules[k]!, fits(p.rules[k]!, v)));
    }
    placed.push(v);
    at++;
    lit = -1;
    env.beep(560, 60);
    if (at === p.numbers.length) {
      over = true;
      mark(true);
    }
  };
  const guess = (r: Rule) => {
    if (over || gone.has(r)) return;
    if (same(r, p.rules[0]!)) {
      over = true;
      return mark(true);
    }
    gone.add(r);
    const odd = p.numbers.find((v) => fits(r, v) !== fits(p.rules[0]!, v))!;
    mark(false, S.misfit(odd));
  };
  const small = (ui: Ui, v: number, x: number, y: number) => ui.text(String(v), x, y, 20, '#fff', 'center', undefined, 900);

  const drawGuess = (ui: Ui) => {
    ui.text(S.guess, W / 2, 92, 20, '#fff', 'center', W - 20, 800);
    ring(ui, W / 2, 234, 92, COLS[0]!);
    const inside = p.numbers.filter((v) => fits(p.rules[0]!, v));
    const outside = p.numbers.filter((v) => !fits(p.rules[0]!, v));
    inside.forEach((v, k) => small(ui, v, W / 2 + (k % 2 ? 34 : -34), 208 + Math.floor(k / 2) * 54));
    outside.forEach((v, k) => ui.text(String(v), k % 2 ? W - 42 : 42, k < 2 ? 154 : 320, 20, '#a5b4fc', 'center', undefined, 900));
    p.options.forEach((r, k) => {
      const x = 14 + (k % 2) * 168;
      ui.btn(x, 376 + Math.floor(k / 2) * 72, 164, 64, S.rule(r), () => guess(r), { size: 18, off: gone.has(r) || over });
    });
  };
  const drawSort = (ui: Ui) => {
    const v = p.numbers[at];
    if (v !== undefined) {
      ui.box(W / 2 - 40, 74, 80, 54, 14, '#fde047');
      ui.text(String(v), W / 2, 102, 32, '#312e81', 'center', undefined, 900);
    }
    p.rules.forEach((r, k) => {
      ui.box(two ? 8 + k * 174 : 80, 136, two ? 170 : 200, 34, 10, COLS[k]!);
      ui.text(S.rule(r), two ? 93 + k * 174 : W / 2, 154, 18, '#0f172a', 'center', two ? 160 : 190, 900);
    });
    const parts: [w: number, x: number][] = two ? [[1, 66], [3, W / 2], [2, W - 66]] : [[1, W / 2]];
    if (two) {
      ring(ui, 122, 290, 108, COLS[0]!);
      ring(ui, W - 122, 290, 108, COLS[1]!);
    } else ring(ui, W / 2, 290, 108, COLS[0]!);
    for (const [w, x] of parts) {
      if (lit === w) ui.box(x - 48, 224, 96, 132, 20, 'rgba(253,224,71,0.4)');
      placed.filter((n) => where(p.rules, n) === w).forEach((n, k) => small(ui, n, x + SPOTS[k % 7]![0], 280 + SPOTS[k % 7]![1]));
      ui.hot(two ? x - 56 : x - 100, 190, two ? 112 : 200, 200, () => put(w));
    }
    ui.btn(14, 424, W - 28, 104, '', () => put(0), { fill: lit === 0 ? '#a16207' : '#3730a3', off: over });
    ui.text(S.out, W / 2, 446, 18, '#c7d2fe', 'center', undefined, 800);
    placed.filter((n) => !where(p.rules, n)).forEach((n, k) => small(ui, n, 60 + (k % 5) * 60, 480 + Math.floor(k / 5) * 26));
  };
  return {
    render: (ui) => (p.mode === 'guess' ? drawGuess(ui) : drawSort(ui)),
    hint() {
      if (over) return false;
      if (p.mode === 'guess') {
        const bad = p.options.filter((r) => !same(r, p.rules[0]!) && !gone.has(r));
        if (!bad.length) return false;
        bad.slice(0, 2).forEach((r) => gone.add(r));
      } else {
        const w = where(p.rules, p.numbers[at]!);
        if (lit === w) return false;
        lit = w;
      }
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'number-sorters',
  theme: { bg: '#312e81', panel: '#3730a3', accent: '#fde047', ink: '#eef2ff' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, env.level < 4 ? 2 : 3, (i, mark) => sort(env, i, mark)),
};
