import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { empty, lift, makePuzzle, solve, starsFor, type Yard } from './logic';
import { STRINGS } from './strings';

const GROUND = 508;

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  let y: Yard = p.yard;
  let past: Yard[] = [];
  let held = -1;
  let lifts = 0;
  let note = '';
  let verdict: Verdict | null = null;
  const n = y.stacks.length;
  const cw = 344 / n;
  const bw = Math.min(76, cw - 8);
  const bh = Math.min(54, 250 / p.height);

  const move = (from: number, to: number): boolean => {
    const t = lift(y, [from, to], p.height);
    if (!t) return false;
    past.push(y);
    env.beep(t.next > y.next ? 700 : 300, t.next > y.next ? 140 : 50);
    y = t;
    lifts++;
    if (empty(y)) verdict = { stars: starsFor(lifts, p.par), why: S.why(lifts, p.par) };
    return true;
  };
  const tap = (i: number) => {
    if (verdict) return;
    note = '';
    if (held < 0) {
      if (y.stacks[i]!.length) held = i;
      env.beep(420, 30);
      return;
    }
    if (held !== i && !move(held, i)) {
      note = S.full;
      env.beep(180, 120);
      return;
    }
    held = -1;
  };
  const undo = () => {
    const q = past.pop();
    if (!q || verdict) return;
    y = q;
    lifts--;
    held = -1;
    note = '';
  };
  const box = (ui: Ui, v: number, x: number, top: number, w: number, h: number) => {
    const { g } = ui;
    ui.box(x - w / 2, top, w, h, 4, `hsl(${(v * 67) % 360} 62% 42%)`, v === y.next ? '#fde047' : 'rgba(0,0,0,0.35)', v === y.next ? 3 : 1.5);
    g.fillStyle = 'rgba(0,0,0,0.16)';
    for (let k = 1; k < 6; k++) g.fillRect(x - w / 2 + (k * w) / 6, top + 3, 2, h - 6);
    ui.text(String(v), x, top + h / 2, h * 0.55, '#fff', 'center', undefined, 900);
  };

  return {
    render(ui) {
      const { g } = ui;
      ui.text(S.lifts(lifts, p.par), 12, 64, 13, '#cffafe', 'left');
      ui.text(note || (empty(y) ? '' : S.next(y.next)), W - 12, 64, 14, note ? '#fca5a5' : '#fde047', 'right', undefined, 800);
      // The ship, with what it has loaded.
      g.fillStyle = '#0369a1';
      g.fillRect(0, 138, W, 22);
      g.fillStyle = '#7f1d1d';
      g.beginPath();
      g.moveTo(24, 116);
      g.lineTo(336, 116);
      g.lineTo(308, 150);
      g.lineTo(48, 150);
      g.fill();
      g.fillStyle = '#e2e8f0';
      g.fillRect(48, 88, 22, 28);
      for (let v = 1; v < y.next; v++) box(ui, v, 88 + ((v - 1) % 10) * 23, 98 - Math.floor((v - 1) / 10) * 18, 21, 17);
      // The yard and its crane.
      g.fillStyle = '#475569';
      g.fillRect(0, GROUND, W, 12);
      g.fillStyle = '#fbbf24';
      g.fillRect(0, 178, W, 6);
      for (let i = 0; i < n; i++) {
        const x = 8 + (i + 0.5) * cw;
        const limit = GROUND - p.height * bh;
        ui.box(x - bw / 2 - 2, limit - 2, bw + 4, GROUND - limit + 2, 4, 'rgba(255,255,255,0.06)', held >= 0 && held !== i && y.stacks[i]!.length < p.height ? '#fde047' : 'rgba(255,255,255,0.14)', 1.5);
        const s = y.stacks[i]!;
        s.forEach((v, k) => {
          const up = held === i && k === s.length - 1;
          const top = up ? 206 : GROUND - (k + 1) * bh;
          if (up) {
            g.strokeStyle = '#e2e8f0';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(x, 184);
            g.lineTo(x, top);
            g.stroke();
          }
          box(ui, v, x, top, bw, bh - 2);
        });
        ui.hot(x - cw / 2, 190, cw, GROUND - 190, () => tap(i), { key: i + 1 });
      }
      const stuck = !verdict && y.stacks.every((s, a) => !s.length || y.stacks.every((t, b) => a === b || t.length >= p.height));
      if (stuck) ui.text(S.stuck, W / 2, 530, 13, '#fca5a5');
      ui.btn(90, 538, W - 180, 44, S.undo, undo, { off: !past.length });
    },
    restart() {
      y = p.yard;
      past = [];
      held = -1;
      lifts = 0;
      note = '';
    },
    hint() {
      const l = solve(y, p.height)?.[0];
      held = -1;
      return !!l && move(l[0], l[1]);
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'stackyard',
  theme: { bg: '#0f4c5c', panel: '#155e75', accent: '#fde047', ink: '#ecfeff' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
