import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { cell, go, makePuzzle, MAX_STEPS, N, solve, stepsFor, type At, type Step } from './logic';
import { STRINGS } from './strings';

const ICON: Record<Step, string> = { N: '↑', E: '→', S: '↓', W: '←', F1: '▲1', F2: '▲2', F3: '▲3', L: '↰', R: '↱' };

function hunt(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level, i);
  const spot = p.mode === 'spot';
  const u = spot ? 52 : 44;
  const x0 = (W - u * N) / 2 + 10;
  const y0 = 112;
  const px = (x: number) => x0 + (x + 0.5) * u;
  const py = (y: number) => y0 + (N - 0.5 - y) * u;
  let steps: Step[] = [];
  /** Where the pirate is drawn, and the squares still to walk. */
  let at: At = { ...p.start };
  let walk: { to: At; step: number }[] | null = null;
  /** How the walk will end. */
  let bump = false;
  let wait = 0;
  let now = -1;
  let found = false;
  const dug = new Set<number>();
  /** A hint shows the treasure's square. */
  let shown = false;

  const home = () => {
    at = { ...p.start };
    walk = null;
    now = -1;
  };
  const run = () => {
    if (walk || found || !steps.length) return;
    home();
    walk = [];
    bump = false;
    let cur: At = { ...p.start };
    for (let k = 0; k < steps.length; k++) {
      const list = go(p, cur, steps[k]!);
      if (!list) {
        bump = true;
        walk.push({ to: cur, step: k });
        break;
      }
      for (const to of list) walk.push({ to, step: k });
      cur = list.at(-1)!;
    }
    wait = 0.25;
  };
  const arrive = () => {
    walk = null;
    if (!bump && at.x === p.chest.x && at.y === p.chest.y) {
      found = true;
      const over = steps.length > p.par;
      mark(true, over ? S.fewer(p.par) : undefined, over);
      return;
    }
    mark(false, bump ? S.bump : S.stop);
    const k = now;
    home();
    now = bump ? k : -1;
  };
  const add = (s: Step) => {
    if (walk || found || steps.length >= MAX_STEPS) return;
    steps.push(s);
    now = -1;
    env.beep(420, 40);
  };
  const dig = (x: number, y: number) => {
    if (found) return;
    if (x === p.chest.x && y === p.chest.y) {
      found = true;
      mark(true);
    } else if (!dug.has(cell(x, y))) {
      dug.add(cell(x, y));
      mark(false, p.near ? S.here : S.there(x, y));
    }
  };
  const clue = (): string => {
    const { x, y } = p.chest;
    if (p.near) {
      const dx = x - p.near.x;
      const dy = y - p.near.y;
      return S.near(dx > 0 ? S.right(dx) : S.left(-dx), dy > 0 ? S.up(dy) : S.down(-dy));
    }
    return p.buried ? S.dig(x, y) : S.find;
  };

  return {
    update(dt) {
      if (!walk) return;
      wait -= dt;
      if (wait > 0) return;
      const next = walk.shift();
      if (!next) return arrive();
      at = next.to;
      now = next.step;
      env.beep(330, 30);
      wait = 0.3;
    },
    render(ui) {
      const { g } = ui;
      ui.text(clue(), W / 2, 90, 20, '#fff', 'center', W - 20, 800);
      ui.box(x0 - 5, y0 - 5, u * N + 10, u * N + 10, 8, '#b45309');
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          ui.box(px(x) - u / 2 + 1, py(y) - u / 2 + 1, u - 2, u - 2, 4, (x + y) % 2 ? '#fde68a' : '#fcd98a');
          const c = cell(x, y);
          if (p.rocks.has(c)) ui.text('🪨', px(x), py(y), u * 0.62);
          if (dug.has(c)) ui.text('🕳️', px(x), py(y), u * 0.6);
          if (p.near && p.near.x === x && p.near.y === y) ui.text('🌴', px(x), py(y), u * 0.72);
          if (p.chest.x === x && p.chest.y === y && (found || !p.buried || shown)) ui.text('💰', px(x), py(y), u * 0.66);
          if (spot) ui.hot(px(x) - u / 2, py(y) - u / 2, u, u, () => dig(x, y));
        }
      for (let k = 0; k < N; k++) {
        ui.text(String(k), px(k), y0 + u * N + 18, 16, '#fef3c7', 'center', undefined, 900);
        ui.text(String(k), x0 - 18, py(k), 16, '#fef3c7', 'center', undefined, 900);
      }
      if (spot) return;
      // The pirate, with a beak the way they face.
      g.save();
      g.translate(px(at.x), py(at.y));
      if (p.mode === 'turn') {
        g.rotate((at.dir * Math.PI) / 2);
        g.fillStyle = '#1d4ed8';
        g.beginPath();
        g.moveTo(0, -u * 0.5);
        g.lineTo(u * 0.24, -u * 0.18);
        g.lineTo(-u * 0.24, -u * 0.18);
        g.fill();
        g.rotate((-at.dir * Math.PI) / 2);
      }
      const dot = (x: number, y: number, rad: number, col: string, from = 0, to = Math.PI * 2) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, rad, from, to);
        g.fill();
      };
      const k = u * 0.28;
      dot(0, 0, k, '#e0a878');
      dot(0, 0, k, '#dc2626', Math.PI * 1.02, Math.PI * 1.98);
      dot(-k * 0.38, k * 0.18, k * 0.3, '#111827');
      dot(k * 0.38, k * 0.18, k * 0.13, '#111827');
      ui.box(-k * 0.4, k * 0.55, k * 0.8, k * 0.16, 2, '#7c2d12');
      g.restore();
      // The steps so far.
      ui.box(10, 404, W - 20, 34, 8, 'rgba(0,0,0,0.25)');
      steps.forEach((s, k) => {
        const x = 12 + k * 28;
        ui.box(x + 1, 407, 26, 28, 5, k === now ? '#f59e0b' : '#fef3c7');
        ui.text(ICON[s], x + 14, 422, s.length > 1 ? 13 : 18, '#451a03', 'center', undefined, 900);
      });
      const pad = stepsFor(p.mode);
      const bw = (W - 20) / pad.length;
      pad.forEach((s, k) => ui.btn(10 + k * bw + 2, 444, bw - 4, 50, ICON[s], () => add(s), { size: s.length > 1 ? 19 : 26, off: !!walk || steps.length >= MAX_STEPS }));
      ui.btn(12, 500, 76, 44, '⌫', () => void (walk || steps.pop()), { size: 22, off: !!walk || !steps.length });
      ui.btn(96, 500, W - 108, 44, S.go, run, { fill: '#16a34a', size: 20, off: !!walk || !steps.length });
    },
    restart() {
      if (found) return;
      steps = [];
      home();
    },
    hint() {
      if (found || walk) return false;
      if (p.buried && !shown) {
        shown = true;
        return true;
      }
      if (spot) return false;
      // Keep the steps that are right so far, and add the next.
      for (let keep = steps.length; keep >= 0; keep--) {
        let cur: At | undefined = { ...p.start };
        for (const s of steps.slice(0, keep)) cur = cur && go(p, cur, s)?.at(-1);
        const rest = cur && solve(p, cur);
        if (!rest?.length || keep + rest.length > p.par) continue;
        steps = [...steps.slice(0, keep), rest[0]!];
        return true;
      }
      return false;
    },
  };
}

export const spec: IqSpec = {
  id: 'treasure-steps',
  theme: { bg: '#0f766e', panel: '#115e59', accent: '#fde68a', ink: '#f0fdfa' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, env.level < 5 ? 5 : 3, (i, mark) => hunt(env, i, mark)),
};
