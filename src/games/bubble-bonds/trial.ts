import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { fill, find, group, makeGoal, makes } from './logic';
import { STRINGS } from './strings';

const COLORS = ['#f472b6', '#60a5fa', '#34d399', '#fbbf24', '#a78bfa', '#fb923c', '#22d3ee', '#f87171'];
const SPOT = [
  [64, 178],
  [180, 172],
  [296, 180],
  [114, 278],
  [246, 276],
  [60, 376],
  [180, 376],
  [300, 378],
] as const;
/** Groups to pop in each task. */
const GROUPS = 4;

function bonds(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const goal = makeGoal(env.rng, env.level, i);
  const values = fill(env.rng, goal);
  /** How far each bubble has grown: 1 is full size. */
  const size = values.map(() => 1);
  let picked: number[] = [];
  let popped = 0;

  const say = (list: number[]) => {
    const sorted = goal.rule === 'gap' ? [...list].sort((a, b) => b - a) : list;
    return sorted.join(goal.rule === 'add' ? ' + ' : goal.rule === 'gap' ? ' − ' : ' × ');
  };
  const tap = (k: number) => {
    if (picked.includes(k)) {
      picked = picked.filter((q) => q !== k);
      return;
    }
    picked.push(k);
    env.beep(400 + picked.length * 90, 50);
    if (picked.length < goal.need) return;
    const list = picked.map((q) => values[q]!);
    const got = makes(goal, list);
    if (got === goal.target) {
      popped++;
      if (popped === GROUPS) mark(true, `${say(list)} = ${got}`);
      else {
        env.beep(760, 110);
        const next = group(env.rng, goal);
        picked.forEach((q, n) => {
          values[q] = next[n]!;
          size[q] = 0;
        });
      }
    } else mark(false, `${say(list)} = ${got}`);
    picked = [];
  };

  return {
    update(dt) {
      size.forEach((s, k) => (size[k] = Math.min(1, s + dt * 2.5)));
    },
    render(ui) {
      const { g } = ui;
      ui.text(S.ask[goal.rule](goal.target), W / 2, 96, 26, '#fff', 'center', W - 24, 900);
      values.forEach((v, k) => {
        const on = picked.includes(k);
        const x = SPOT[k]![0] + Math.sin(ui.time * 0.9 + k * 2) * 5;
        const y = SPOT[k]![1] + Math.cos(ui.time * 1.1 + k) * 6;
        const r = (on ? 47 : 43) * size[k]!;
        g.fillStyle = COLORS[k]!;
        g.globalAlpha = 0.9;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
        if (on) {
          g.strokeStyle = '#fff';
          g.lineWidth = 5;
          g.stroke();
        }
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.beginPath();
        g.ellipse(x - r * 0.4, y - r * 0.52, r * 0.2, r * 0.12, -0.7, 0, Math.PI * 2);
        g.fill();
        if (size[k]! > 0.5) ui.text(String(v), x, y + 2, 30, '#0f172a', 'center', undefined, 900);
        ui.hot(SPOT[k]![0] - 48, SPOT[k]![1] - 48, 96, 96, () => tap(k));
      });
      // The sum so far.
      const bw = 62;
      const sign = goal.rule === 'add' ? '+' : goal.rule === 'gap' ? '−' : '×';
      const all = (goal.need + 1) * bw + goal.need * 26;
      for (let n = 0; n <= goal.need; n++) {
        const x = W / 2 - all / 2 + n * (bw + 26);
        const last = n === goal.need;
        ui.box(x, 448, bw, 52, 10, last ? '#fde047' : 'rgba(255,255,255,0.18)', last ? undefined : '#fff', 2);
        const v = last ? goal.target : picked[n] === undefined ? '?' : values[picked[n]!]!;
        ui.text(String(v), x + bw / 2, 475, 26, last ? '#422006' : '#fff', 'center', undefined, 900);
        if (!last) ui.text(n === goal.need - 1 ? '=' : sign, x + bw + 13, 475, 24, '#fff');
      }
      for (let n = 0; n < GROUPS; n++) {
        g.fillStyle = n < popped ? '#fde047' : 'rgba(255,255,255,0.25)';
        g.beginPath();
        g.arc(W / 2 + (n - (GROUPS - 1) / 2) * 24, 526, 8, 0, Math.PI * 2);
        g.fill();
      }
    },
    hint() {
      const list = find(goal, values);
      if (!list) return false;
      picked = list.slice(0, goal.need - 1);
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'bubble-bonds',
  theme: { bg: '#1e40af', panel: '#1d4ed8', accent: '#fde047', ink: '#eff6ff' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, 2, (i, mark) => bonds(env, i, mark)),
};
