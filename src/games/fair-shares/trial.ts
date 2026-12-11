import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W, type Ui } from '../shared/iq/ui';
import { pick } from '../shared/iq/rules';
import { pickStrings } from '../shared/i18n';
import { each, makePuzzle, rest } from './logic';
import { STRINGS } from './strings';

const TREATS = ['🍪', '🍓', '🍬', '🧁', '🍒', '🥕'];
const FRIENDS = ['🐻', '🐰', '🦊', '🐼', '🐨', '🐯', '🐸', '🐵'];

function share(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level, i);
  const treat = pick(env.rng, TREATS);
  const bags = p.mode === 'bags';
  /** How many each plate has, or how many bags are full. */
  let got = 0;
  let guess = 1;
  let told = false;
  let over = false;

  const win = () => {
    over = true;
    got = each(p);
    mark(true, S.yes(p.treats, p.by, each(p), rest(p)));
  };
  const give = (n: number) => {
    if (over) return;
    if ((got + n) * p.by > p.treats) return mark(false, S.short);
    got += n;
    env.beep(460, 60);
  };
  const done = () => (got === each(p) ? win() : mark(false, S.few));
  const go = () => {
    if (guess === each(p)) return win();
    mark(false, guess > each(p) ? S.many(guess, p.by, guess * p.by) : S.few);
  };
  /** Treats in neat rows inside a box. */
  const heap = (ui: Ui, n: number, x: number, y: number, w: number, h: number, most: number) => {
    if (!n) return;
    const cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt((n * w) / h))));
    const rows = Math.ceil(n / cols);
    const s = Math.min(most, w / cols, h / rows);
    for (let k = 0; k < n; k++) {
      const row = Math.floor(k / cols);
      const inRow = Math.min(cols, n - row * cols);
      ui.text(treat, x + w / 2 + ((k % cols) - (inRow - 1) / 2) * s, y + h / 2 + (row - (rows - 1) / 2) * s, s * 0.82);
    }
  };

  return {
    render(ui) {
      const left = p.treats - got * p.by;
      ui.text(bags ? S.bags(p.treats, treat, p.by) : S.share(p.treats, treat, p.by), W / 2, 90, 18, '#fff', 'center', W - 24, 800);
      ui.box(20, 108, W - 40, 136, 14, '#fdf4ff');
      heap(ui, left, 28, 114, W - 100, 124, 34);
      ui.text('🐶', W - 48, 206, 40);
      if (over && rest(p)) ui.text('💛', W - 48, 166, 22);
      // Plates, or bags.
      const n = bags ? Math.max(got, 1) : p.by;
      const per = n <= 4 ? n : Math.ceil(n / 2);
      const rows = Math.ceil(n / per);
      const pw = Math.min(110, 336 / per);
      const ph = rows > 1 ? 84 : 120;
      for (let k = 0; k < n; k++) {
        const row = Math.floor(k / per);
        const inRow = Math.min(per, n - row * per);
        const x = W / 2 + ((k % per) - (inRow - 1) / 2) * pw - pw / 2;
        const y = 252 + row * (ph + 4) + (rows > 1 ? 0 : 24);
        ui.box(x + 3, y, pw - 6, ph, bags ? 8 : 20, bags ? '#fcd34d' : '#fff');
        ui.text(bags ? '🛍️' : FRIENDS[k % 8]!, x + pw / 2, y + 16, 24);
        heap(ui, bags ? (got ? p.by : 0) : got, x + 8, y + 32, pw - 16, ph - 38, 26);
      }
      if (p.deal) {
        const sizes = p.treats >= 20 ? [1, 2, 5] : [1, 2];
        const bw = 336 / sizes.length;
        sizes.forEach((s, k) => ui.btn(12 + k * bw + 3, 436, bw - 6, 50, S.give(s), () => give(s), { fill: '#9333ea', size: 17 }));
        ui.btn(80, 494, W - 160, 50, S.done, done, { fill: '#16a34a', size: 20 });
        return;
      }
      ui.text(bags ? S.howBags : S.how, 14, 462, 16, '#f5d0fe', 'left', 150, 800);
      ui.btn(170, 436, 54, 52, '−', () => (guess = Math.max(0, guess - 1)), { size: 26, off: told });
      ui.text(String(guess), 254, 463, 34, '#fff', 'center', undefined, 900);
      ui.btn(290, 436, 54, 52, '+', () => (guess = Math.min(30, guess + 1)), { size: 26, off: told });
      ui.btn(80, 494, W - 160, 50, bags ? S.goBags : S.go, go, { fill: '#16a34a', size: 20 });
    },
    hint() {
      if (over || told) return false;
      if (p.deal) got = Math.max(0, each(p) - 1);
      else {
        guess = each(p);
        told = true;
      }
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'fair-shares',
  theme: { bg: '#6b21a8', panel: '#7e22ce', accent: '#f0abfc', ink: '#faf5ff' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, 4, (i, mark) => share(env, i, mark)),
};
