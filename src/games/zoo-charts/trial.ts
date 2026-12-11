import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { shuffle } from '../shared/iq/rules';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { makeJob, ROWS, unitOf, type Chart } from './logic';
import { STRINGS } from './strings';

const FACE = ['🐘', '🦁', '🐧', '🐒', '🦓', '🐢', '🦜', '🐍'];
const COLS = ['#f472b6', '#60a5fa', '#34d399', '#fbbf24'];
const X0 = 48;

function bars(ui: Ui, c: Chart, counts: number[], top: number, base: number): void {
  const { g } = ui;
  const cw = (W - X0 - 12) / c.kinds.length;
  const row = (base - top) / ROWS;
  ui.box(X0, top - 6, W - X0 - 10, base - top + 6, 4, '#fff');
  for (let r = 0; r <= ROWS; r++) {
    g.fillStyle = r ? '#cbd5e1' : '#334155';
    g.fillRect(X0, base - r * row - 1, W - X0 - 10, r ? 1.5 : 3);
    ui.text(String(r * c.step), X0 - 8, base - r * row, 14, '#fff', 'right', undefined, 800);
  }
  counts.forEach((v, k) => {
    const x = X0 + k * cw;
    const h = (v / c.step) * row;
    if (v) ui.box(x + cw * 0.2, base - h, cw * 0.6, h, 4, COLS[k]!);
    ui.text(FACE[c.kinds[k]!]!, x + cw / 2, base + 20, 28);
  });
}
/** Rows of pictures, the last one perhaps only half. */
function pictures(ui: Ui, c: Chart, top: number): void {
  const { g } = ui;
  c.counts.forEach((v, k) => {
    const y = top + k * 64;
    const face = FACE[c.kinds[k]!]!;
    ui.box(10, y, W - 20, 58, 8, k % 2 ? '#fef9c3' : '#fffbeb');
    ui.text(face, 40, y + 30, 34);
    g.fillStyle = '#334155';
    g.fillRect(70, y + 6, 2, 46);
    for (let n = 0; n < v / c.step; n++) {
      const x = 102 + n * 50;
      g.save();
      if (n + 1 > v / c.step) {
        g.beginPath();
        g.rect(x - 24, y, 24, 58);
        g.clip();
      }
      g.fillStyle = '#16a34a';
      g.beginPath();
      g.arc(x, y + 29, 20, 0, Math.PI * 2);
      g.fill();
      ui.text('🐾', x, y + 30, 22);
      g.restore();
    }
  });
}
function tally(ui: Ui, n: number, x: number, y: number): void {
  const { g } = ui;
  g.strokeStyle = '#1e293b';
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  g.beginPath();
  for (let k = 0; k < n; k++) {
    const bx = x + Math.floor(k / 5) * 32;
    if (k % 5 === 4) {
      g.moveTo(bx - 3, y + 8);
      g.lineTo(bx + 21, y - 8);
    } else {
      g.moveTo(bx + (k % 5) * 6, y - 9);
      g.lineTo(bx + (k % 5) * 6, y + 9);
    }
  }
  g.stroke();
}

function job(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const j = makeJob(env.rng, env.level, i);
  const c = j.chart;
  const name = (k: number) => FACE[c.kinds[k]!]!;
  let over = false;
  if (j.mode === 'ask') {
    const gone = new Set<number>();
    const choose = (v: number) => {
      if (over || gone.has(v)) return;
      if (v === j.answer) {
        over = true;
        return mark(true);
      }
      gone.add(v);
      mark(false);
    };
    const { q } = j;
    const text = q.ask === 'count' ? S.ask.count(name(q.a)) : q.ask === 'more' ? S.ask.more(name(q.a), name(q.b)) : q.ask === 'both' ? S.ask.both(name(q.a), name(q.b)) : S.ask[q.ask];
    const faces = q.ask === 'most' || q.ask === 'fewest';
    return {
      render(ui) {
        if (c.style === 'pictures') {
          ui.text(S.key('🐾', c.step), W / 2, 92, 22, '#fff', 'center', undefined, 900);
          pictures(ui, c, 112);
        } else bars(ui, c, c.counts, 92, 360);
        ui.text(text, W / 2, 428, 20, '#fff', 'center', W - 20, 800);
        const bw = (W - 20) / j.options.length;
        j.options.forEach((v, k) => ui.btn(10 + k * bw + 3, 460, bw - 6, 70, faces ? name(v) : String(v), () => choose(v), { size: 28, off: gone.has(v) || over }));
      },
      hint() {
        const bad = j.options.filter((v) => v !== j.answer && !gone.has(v));
        if (over || !bad.length) return false;
        bad.slice(0, 2).forEach((v) => gone.add(v));
        return true;
      },
    };
  }

  const counts = c.counts.map(() => 0);
  const unit = unitOf(c.step);
  const told = new Set<number>();
  const herd = shuffle(env.rng, c.counts.flatMap((n, k) => Array<number>(n).fill(k)));
  const add = (k: number, by: number) => {
    if (over || told.has(k)) return;
    const v = counts[k]! + by * unit;
    if (v < 0 || v > ROWS * c.step) return;
    counts[k] = v;
    env.beep(340 + (v / c.step) * 40, 40);
  };
  const done = () => {
    if (over) return;
    const bad = counts.findIndex((v, k) => v !== c.counts[k]);
    if (bad >= 0) return mark(false, S.no(name(bad)));
    over = true;
    mark(true);
  };
  return {
    render(ui) {
      ui.box(10, 76, W - 20, 120, 10, '#ecfccb');
      if (j.show === 'animals') {
        const per = Math.max(7, Math.ceil(herd.length / 3));
        const s = (W - 30) / per;
        herd.forEach((k, n) => ui.text(name(k), 15 + ((n % per) + 0.5) * s, 98 + Math.floor(n / per) * 38, Math.min(30, s * 0.85)));
      } else {
        c.counts.forEach((v, k) => {
          const y = 90 + k * (112 / c.counts.length);
          ui.text(name(k), 34, y + 4, 23);
          tally(ui, v, 66, y + 3);
        });
      }
      bars(ui, c, counts, 214, 398);
      const cw = (W - X0 - 12) / counts.length;
      counts.forEach((_, k) => {
        const x = X0 + k * cw + 2;
        const w = (cw - 6) / 2;
        ui.btn(x, 440, w, 48, '−', () => add(k, -1), { size: 24, off: told.has(k) || over });
        ui.btn(x + w + 2, 440, w, 48, '+', () => add(k, 1), { size: 24, off: told.has(k) || over });
      });
      ui.btn(80, 494, W - 160, 50, S.done, done, { fill: '#16a34a', size: 20 });
    },
    hint() {
      const k = counts.findIndex((v, q) => v !== c.counts[q]);
      if (over || k < 0) return false;
      counts[k] = c.counts[k]!;
      told.add(k);
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'zoo-charts',
  theme: { bg: '#166534', panel: '#15803d', accent: '#fde047', ink: '#f0fdf4' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, 4, (i, mark) => job(env, i, mark)),
};
