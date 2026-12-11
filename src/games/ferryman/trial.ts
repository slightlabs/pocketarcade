import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { canSail, cost, cross, everyone, makePuzzle, problem, solve, START, starsFor } from './logic';
import { STRINGS } from './strings';

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const timed = p.kind === 'clock';
  const oars = p.who.some((w) => !w.rows) && p.who.filter((w) => w.rows).length > 1;
  let s = START;
  let aboard = 0;
  let spent = 0;
  let note = '';
  /** How far across the boat has got, 0 to 1. */
  let sail = 0;
  let verdict: Verdict | null = null;

  const weight = () => p.who.reduce((n, w, i) => n + (aboard & (1 << i) ? w.weight : 0), 0);
  const tap = (i: number) => {
    if (sail) return;
    note = '';
    const bit = 1 << i;
    if (aboard & bit) aboard &= ~bit;
    else {
      const count = p.who.filter((_, k) => aboard & (1 << k)).length;
      if (count >= p.seats) note = S.full;
      else if (weight() + p.who[i]!.weight > p.load) note = S.heavy;
      else aboard |= bit;
    }
    env.beep(aboard & bit ? 480 : 340, 40);
  };
  const row = () => {
    if (sail || !aboard) return;
    if (!canSail(p, aboard)) {
      note = S.noRow;
      return;
    }
    const bad = problem(p, cross(s, aboard));
    if (bad) {
      note = bad === 'crowd' ? S.crowd : S.eat(p.who[bad[0]]!.icon, p.who[bad[1]]!.icon);
      env.beep(180, 180);
      return;
    }
    sail = 0.001;
    note = '';
  };

  const person = (ui: Ui, i: number, x: number, y: number, hot: boolean) => {
    const w = p.who[i]!;
    ui.text(w.icon, x, y, 32);
    if (timed || p.kind === 'weight') {
      ui.box(x - 10, y + 17, 20, 15, 7, '#0c4a6e');
      ui.text(String(timed ? w.time : w.weight), x, y + 25, 11, '#fff');
    } else if (oars && w.rows) ui.text('🛶', x + 15, y + 17, 13);
    if (hot) ui.hot(x - 22, y - 22, 44, 48, () => tap(i));
  };

  return {
    update(dt) {
      if (!sail || verdict) return;
      sail += dt * (env.reducedMotion ? 8 : 1.5);
      if (sail < 1) return;
      spent += cost(p, aboard);
      s = cross(s, aboard);
      aboard = 0;
      sail = 0;
      env.beep(300, 60);
      if (s.far === everyone(p)) verdict = { stars: starsFor(spent, p.par), why: S.why(spent, p.par, timed) };
    },
    render(ui) {
      const { g } = ui;
      const top = 206;
      const bottom = 410;
      g.fillStyle = '#0e7fb8';
      g.fillRect(0, top, W, bottom - top);
      g.strokeStyle = 'rgba(255,255,255,0.22)';
      g.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const x = ((i * 83 + (env.reducedMotion ? 0 : ui.time * 14)) % 420) - 40;
        const y = top + 14 + ((i * 47) % (bottom - top - 28));
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 9, y - 5, x + 18, y);
        g.quadraticCurveTo(x + 27, y + 5, x + 36, y);
        g.stroke();
      }
      for (const [y, h] of [[84, top - 84], [bottom, 100]] as const) {
        ui.box(0, y, W, h, 0, '#3f7d3a');
        g.fillStyle = '#d6b370';
        g.fillRect(0, y === bottom ? y : y + h - 8, W, 8);
      }
      ui.text(S.far, 10, 96, 10, 'rgba(255,255,255,0.6)', 'left');
      if (p.who.length <= 6) ui.text(S.near, 10, bottom + 91, 10, 'rgba(255,255,255,0.6)', 'left');
      ui.text(timed ? S.mins(spent, p.par) : S.trips(spent, p.par), 10, 62, 13, '#fef9c3', 'left');
      const seats = p.kind === 'weight' ? S.load(weight(), p.load) : S.seats(p.seats);
      ui.text(note || seats, W - 10, 62, 13, note ? '#fecaca' : '#e0f2fe', 'right', undefined, 800);
      // Who must not be left with whom.
      if (p.kind === 'feud') {
        const n = p.feuds.length;
        const per = 7;
        p.feuds.forEach(([a, b], k) => ui.text(`${p.who[a]!.icon}✕${p.who[b]!.icon}`, ((k % per) + 0.5) * (W / Math.min(per, n)), 521 + Math.floor(k / per) * 17, 13, '#fee2e2'));
      }
      const inBoat: number[] = [];
      const banks: [number[], number[]] = [[], []];
      p.who.forEach((_, i) => (aboard & (1 << i) ? inBoat : banks[s.far & (1 << i) ? 1 : 0]).push(i));
      banks.forEach((list, far) => {
        const per = list.length > 6 ? Math.ceil(list.length / 2) : 6;
        list.forEach((i, k) => {
          const row = Math.floor(k / per);
          const inRow = Math.min(per, list.length - row * per);
          const gap = Math.min(58, 340 / inRow);
          const x = W / 2 + ((k % per) - (inRow - 1) / 2) * gap;
          const two = list.length > per;
          const y = (far ? 144 : bottom + 44) + (two ? (row ? 24 : -20) : 0);
          person(ui, i, x, y, !!far === s.over && !sail);
        });
      });
      const t = sail ? Math.min(1, sail) : 0;
      const near = bottom - 46;
      const away = top + 46;
      const by = s.over ? away + (near - away) * t : near + (away - near) * t;
      g.fillStyle = '#6b3410';
      g.beginPath();
      g.moveTo(W / 2 - 92, by - 8);
      g.lineTo(W / 2 + 92, by - 8);
      g.lineTo(W / 2 + 66, by + 30);
      g.lineTo(W / 2 - 66, by + 30);
      g.fill();
      g.fillStyle = '#92500f';
      g.fillRect(W / 2 - 92, by - 12, 184, 8);
      inBoat.forEach((i, k) => person(ui, i, W / 2 + (k - (inBoat.length - 1) / 2) * 44, by - 18, !sail));
      ui.btn(90, 540, W - 180, 42, S.row, row, { fill: aboard ? '#fde047' : undefined, ink: aboard ? '#1c1917' : '#fff', off: !aboard || !!sail, size: 17 });
    },
    restart() {
      s = START;
      aboard = 0;
      spent = 0;
      sail = 0;
      note = '';
    },
    hint() {
      if (sail) return false;
      const g = solve(p, s)?.groups[0];
      if (!g) return false;
      aboard = g;
      row();
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'ferryman',
  theme: { bg: '#1c4532', panel: '#14532d', accent: '#fde047', ink: '#f0fdf4' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
