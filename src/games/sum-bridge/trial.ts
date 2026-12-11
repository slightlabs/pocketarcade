import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { broken, makePuzzle } from './logic';
import { STRINGS } from './strings';

const CW = 78;
const CH = 58;
const GX = 36;
const X0 = (W - CW * 3 - GX * 2) / 2;

function bridge(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level, i);
  const GY = p.col ? 32 : 22;
  const Y0 = p.col ? 112 : 124;
  /** Which plank lies in each gap. */
  let laid = new Map<number, number>();
  const told = new Set<number>();
  let hand: number | null = null;
  let over = false;
  let wrong: number[] = [];

  const at = (c: number) => (p.blanks.includes(c) ? (laid.has(c) ? p.tray[laid.get(c)!]! : null) : p.cells[c]!);
  const lay = (c: number) => {
    if (over || told.has(c)) return;
    wrong = [];
    if (hand === null) {
      // Lift a plank to move it.
      if (laid.has(c)) hand = laid.get(c)!;
      laid.delete(c);
      return;
    }
    laid.set(c, hand);
    hand = null;
    env.beep(480, 50);
  };
  const done = () => {
    if (over) return;
    const now = p.cells.map((_, c) => at(c));
    if (now.some((v) => v === null)) return mark(false, S.full, false);
    const bad = broken(p, now as number[])[0];
    if (bad) {
      wrong = bad.at;
      const [a, b, c] = bad.at.map((q) => now[q]);
      return mark(false, S.no(`${a} ${bad.op} ${b} = ${c}`));
    }
    over = true;
    wrong = [];
    mark(true);
  };
  return {
    render(ui) {
      ui.text(S.say, W / 2, 90, 18, '#fff', 'center', W - 20, 800);
      const px = (c: number) => X0 + (c % 3) * (CW + GX);
      const py = (c: number) => Y0 + Math.floor(c / 3) * (CH + GY);
      for (let c = 0; c < 9; c++) {
        const x = px(c);
        const y = py(c);
        const gap = p.blanks.includes(c);
        const v = at(c);
        ui.box(x, y, CW, CH, 10, v === null ? 'rgba(0,0,0,0.3)' : gap ? (told.has(c) ? '#fde047' : '#fbbf24') : '#fffbeb', wrong.includes(c) ? '#dc2626' : gap ? '#fff' : '#b45309', wrong.includes(c) ? 5 : 2);
        if (v !== null) ui.text(String(v), x + CW / 2, y + CH / 2 + 1, 28, '#451a03', 'center', undefined, 900);
        if (gap) ui.hot(x - 6, y - 6, CW + 12, CH + 12, () => lay(c));
        if (c % 3 < 2) ui.text(c % 3 ? '=' : p.rows[Math.floor(c / 3)]!, x + CW + GX / 2, y + CH / 2 + 1, 28, '#fff', 'center', undefined, 900);
        if (p.col && c < 6) ui.text(c < 3 ? p.col : '=', x + CW / 2, y + CH + GY / 2 + 1, 24, '#fff', 'center', undefined, 900);
      }
      const used = new Set(laid.values());
      const per = 4;
      p.tray.forEach((v, k) => {
        if (used.has(k)) return;
        const x = 12 + (k % per) * 85;
        ui.btn(x, 374 + Math.floor(k / per) * 56, 80, 50, String(v), () => (hand = hand === k ? null : k), { fill: hand === k ? '#fff' : '#b45309', ink: hand === k ? '#451a03' : '#fff', size: 24 });
      });
      ui.btn(80, 492, W - 160, 52, S.done, done, { fill: '#16a34a', size: 20 });
    },
    restart() {
      laid = new Map([...laid].filter(([c]) => told.has(c)));
      hand = null;
      wrong = [];
    },
    hint() {
      if (over) return false;
      const c = p.blanks.find((q) => at(q) !== p.cells[q]);
      if (c === undefined) return false;
      const v = p.cells[c]!;
      const locked = new Set([...told].map((q) => laid.get(q)));
      const k = p.tray.findIndex((t, q) => t === v && !locked.has(q));
      if (k < 0) return false;
      for (const [q, t] of laid) if (t === k) laid.delete(q);
      laid.set(c, k);
      told.add(c);
      hand = null;
      wrong = [];
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'sum-bridge',
  theme: { bg: '#075985', panel: '#0369a1', accent: '#fbbf24', ink: '#f0f9ff' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, 3, (i, mark) => bridge(env, i, mark)),
};
