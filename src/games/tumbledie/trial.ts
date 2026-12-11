import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { begin, DIRS, makePuzzle, solve, starsFor, step, type Die, type Dir, type State } from './logic';
import { STRINGS } from './strings';

/** Where the spots go, for each face. */
const SPOTS: [number, number][][] = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
function spots(g: CanvasRenderingContext2D, face: number, x: number, y: number, r: number, col: string): void {
  g.fillStyle = col;
  for (const [dx, dy] of SPOTS[face]!) {
    g.beginPath();
    g.arc(x + dx * r, y + dy * r, r * 0.36, 0, Math.PI * 2);
    g.fill();
  }
}

/** The die from above, with its four sides leaning out. */
function drawDie(ui: Ui, d: Die, x: number, y: number, u: number): void {
  const { g } = ui;
  const o = u * 0.47;
  const i = u * 0.27;
  const sides: [number, number, number, string][] = [[d.north, 0, -1, '#cbd5e1'], [d.east, 1, 0, '#94a3b8'], [7 - d.north, 0, 1, '#7c8aa0'], [7 - d.east, -1, 0, '#b6c2d1']];
  for (const [face, dx, dy, col] of sides) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x + dx * i - dy * i, y + dy * i + dx * i);
    g.lineTo(x + dx * o - dy * o, y + dy * o + dx * o);
    g.lineTo(x + dx * o + dy * o, y + dy * o - dx * o);
    g.lineTo(x + dx * i + dy * i, y + dy * i - dx * i);
    g.fill();
    ui.text(String(face), x + dx * u * 0.37, y + dy * u * 0.37, u * 0.17, '#0f172a', 'center', undefined, 900);
  }
  ui.box(x - i - 1, y - i - 1, i * 2 + 2, i * 2 + 2, 5, '#ffffff');
  spots(g, d.top, x, y, u * 0.145, d.top === 1 ? '#dc2626' : '#0f172a');
}

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  let s: State = begin(p);
  let past: State[] = [];
  let rolls = 0;
  let from = { at: s.at, t: 1 };
  let verdict: Verdict | null = null;
  const u = Math.min(86, 336 / p.n);
  const x0 = (W - u * p.n) / 2;
  const y0 = 88 + (400 - u * p.n) / 2;
  const mid = (c: number): [number, number] => [x0 + ((c % p.n) + 0.5) * u, y0 + (Math.floor(c / p.n) + 0.5) * u];

  const go = (dir: Dir): boolean => {
    if (verdict) return false;
    const t = step(p, s, dir);
    if (!t) return false;
    past.push(s);
    from = { at: s.at, t: env.reducedMotion ? 1 : 0 };
    const scored = t.done.length > s.done.length;
    s = t;
    rolls++;
    env.beep(scored ? 780 : 260, scored ? 140 : 40);
    if (s.done.length === p.goals.size) verdict = { stars: starsFor(rolls, p.par), why: S.why(rolls, p.par) };
    return true;
  };
  const undo = () => {
    const q = past.pop();
    if (!q || verdict) return;
    s = q;
    rolls--;
    from = { at: s.at, t: 1 };
  };

  return {
    input(a) {
      // A roll that isn't possible leaves the arrow key to move between the buttons.
      return a.type === 'direction' && a.pressed && go(a.dir);
    },
    update(dt) {
      from.t = Math.min(1, from.t + dt * 8);
    },
    render(ui) {
      const { g } = ui;
      ui.text(S.rolls(rolls, p.par), W / 2, 66, 15, '#dbeafe', 'center', undefined, 800);
      for (let c = 0; c < p.n * p.n; c++) {
        if (p.walls.has(c)) continue;
        const [x, y] = mid(c);
        const goal = p.goals.get(c);
        const lock = p.locks.get(c);
        const done = s.done.includes(c);
        ui.box(x - u / 2 + 2, y - u / 2 + 2, u - 4, u - 4, 8, goal ? (done ? '#15803d' : '#a16207') : lock ? '#6b2149' : '#2f5583');
        if (goal) {
          if (done) ui.text('✓', x, y, u * 0.5, '#bbf7d0', 'center', undefined, 900);
          else spots(g, goal, x, y, u * 0.18, '#fde047');
        }
        if (lock) {
          spots(g, lock, x, y + u * 0.04, u * 0.14, '#fbcfe8');
          ui.text('🔒', x + u * 0.33, y - u * 0.33, u * 0.2);
        }
      }
      for (const dir of Object.keys(DIRS) as Dir[]) {
        const t = step(p, s, dir);
        if (!t) continue;
        const [x, y] = mid(t.at);
        ui.hot(x - u / 2, y - u / 2, u, u, () => go(dir));
      }
      const [ax, ay] = mid(from.at);
      const [bx, by] = mid(s.at);
      const k = from.t;
      drawDie(ui, s.die, ax + (bx - ax) * k, ay + (by - ay) * k, u * (1 + Math.sin(k * Math.PI) * 0.08));
      ui.btn(90, 516, W - 180, 48, S.undo, undo, { off: !past.length });
    },
    restart() {
      s = begin(p);
      past = [];
      rolls = 0;
      from = { at: s.at, t: 1 };
    },
    hint() {
      const dir = solve(p, s)?.[0];
      return !!dir && go(dir);
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'tumbledie',
  theme: { bg: '#1e3a5f', panel: '#1e4976', accent: '#fde047', ink: '#eff6ff' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
