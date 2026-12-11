import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { has, makePuzzle, N, run, solved, starsFor, type Machine, type Pic } from './logic';
import { STRINGS } from './strings';

const ICON: Record<Machine, string> = { turn: '↻', mirror: '⇆', flip: '⇅', negative: '◐', slide: '→', drop: '⤓', grow: '✚', hollow: '▢' };
const C = 15;
const SIZE = C * N;

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const n = p.answer.length;
  let line: (Machine | null)[] = Array.from({ length: n }, () => null);
  let locked = 0;
  let made: Pic[] | null = null;
  let wrong = 0;
  let note = '';
  let verdict: Verdict | null = null;

  const add = (m: Machine) => {
    const at = line.indexOf(null);
    if (at < 0) return;
    line[at] = m;
    note = '';
    env.beep(440 + at * 60, 40);
  };
  const take = (i: number) => {
    if (i < locked || !line[i]) return;
    line[i] = null;
    note = '';
    env.beep(320, 40);
  };
  const go = () => {
    const full = line.filter((m) => m !== null);
    if (full.length < n) {
      note = S.fill;
      return;
    }
    made = p.ins.map((q) => run(full, q));
    if (solved(p, full)) {
      verdict = { stars: starsFor(wrong), why: S.why };
      return;
    }
    wrong++;
    note = S.no;
    env.beep(180, 160);
    if (wrong >= 3) verdict = { stars: 0, why: S.lost(p.answer.map((m) => S.names[m]).join(' → ')) };
  };
  const show = (ui: Ui, q: Pic | null, x: number, y: number, paper: string, ink: string, compare?: Pic) => {
    const { g } = ui;
    ui.box(x - 4, y - 4, SIZE + 8, SIZE + 8, 6, paper);
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        g.fillStyle = q !== null && has(q, c, r) ? ink : 'rgba(0,0,0,0.06)';
        g.fillRect(x + c * C + 0.5, y + r * C + 0.5, C - 1, C - 1);
        if (q !== null && compare !== undefined && has(q, c, r) !== has(compare, c, r)) {
          g.strokeStyle = '#ef4444';
          g.lineWidth = 2;
          g.strokeRect(x + c * C + 2, y + r * C + 2, C - 4, C - 4);
        }
      }
  };
  const machine = (ui: Ui, m: Machine, x: number, y: number, w: number, h: number) => {
    ui.box(x, y, w, h, 8, '#6366f1');
    ui.text(ICON[m], x + w / 2, y + h / 2 - 8, 19, '#fff', 'center', undefined, 800);
    ui.text(S.names[m], x + w / 2, y + h - 10, 11, '#e0e7ff');
  };

  return {
    render(ui) {
      const { g } = ui;
      const k = p.ins.length;
      [S.goes, S.want, S.made].forEach((s, i) => ui.text(s, 6, 62 + i * 102, 11, '#c7d2fe', 'left'));
      p.ins.forEach((q, i) => {
        const x = W / 2 + (i - (k - 1) / 2) * 112 - SIZE / 2 + 8;
        show(ui, q, x, 76, '#fef3c7', '#1e1b4b');
        ui.text('▼', x + SIZE / 2, 162, 12, '#a5b4fc');
        show(ui, p.outs[i]!, x, 178, '#fef3c7', '#1e1b4b');
        show(ui, made ? made[i]! : null, x, 280, made ? '#fef3c7' : 'rgba(255,255,255,0.12)', '#1e1b4b', p.outs[i]);
      });
      const sw = 74;
      const sx = W / 2 - (n * sw) / 2;
      g.fillStyle = '#1e1b4b';
      g.fillRect(0, 372, W, 60);
      for (let i = 0; i < n; i++) {
        const x = sx + i * sw + 4;
        const m = line[i];
        if (m) machine(ui, m, x, 376, sw - 8, 52);
        else {
          ui.box(x, 376, sw - 8, 52, 8, undefined, '#818cf8', 2);
          ui.text(String(i + 1), x + sw / 2 - 4, 402, 16, '#818cf8');
        }
        if (i < locked) ui.box(x, 376, sw - 8, 52, 8, undefined, '#fde047', 3);
        if (m) ui.hot(x, 376, sw - 8, 52, () => take(i));
        if (i < n - 1) ui.text('›', x + sw - 4, 400, 16, '#a5b4fc');
      }
      const per = p.tray.length > 4 ? Math.ceil(p.tray.length / 2) : p.tray.length;
      const rows = Math.ceil(p.tray.length / per);
      const th = rows > 1 ? 46 : 60;
      p.tray.forEach((m, i) => {
        const w = Math.min(92, 344 / per);
        const x = W / 2 + ((i % per) - (per - 1) / 2) * w - w / 2 + 3;
        const y = 438 + Math.floor(i / per) * (th + 3);
        const used = line.includes(m);
        g.globalAlpha = used ? 0.3 : 1;
        machine(ui, m, x, y, w - 6, th);
        g.globalAlpha = 1;
        if (!used) ui.hot(x, y, w - 6, th, () => add(m), { key: i + 1 });
      });
      ui.text(note || S.left(3 - wrong), 12, 560, 12, note ? '#fca5a5' : '#c7d2fe', 'left', 180);
      ui.btn(W - 152, 540, 140, 42, S.run, go, { fill: '#fde047', ink: '#1e1b4b', size: 16 });
    },
    restart() {
      line = line.map((m, i) => (i < locked ? m : null));
      note = '';
    },
    hint() {
      if (locked >= n) return false;
      const m = p.answer[locked]!;
      line = line.map((q, i) => (i < locked ? q : q === m || i === locked ? null : q));
      line[locked] = m;
      locked++;
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'inkworks',
  theme: { bg: '#312e81', panel: '#3730a3', accent: '#fde047', ink: '#eef2ff' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
