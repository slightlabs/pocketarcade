import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { makePuzzle, starsFor } from './logic';
import { ICONS, STRINGS } from './strings';

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const said = p.clues.map((q) => S.say(q));
  /** Which value a person has, for each category. */
  const right = p.cats.map((c) => Array.from({ length: p.n }, (_, i) => p.seat[c]!.indexOf(i)));
  let cells: (number | null)[][] = right.map((r) => r.map(() => null));
  let jot: Set<number>[][] = right.map((r) => r.map(() => new Set()));
  const locked = new Set<string>();
  const done = new Set<number>();
  let sel = { c: 0, i: 0 };
  let noting = false;
  let thief = -1;
  let wrong = 0;
  let note = '';
  let verdict: Verdict | null = null;

  const put = (v: number) => {
    const { c, i } = sel;
    if (locked.has(`${c} ${i}`)) return;
    note = '';
    env.beep(440, 30);
    if (noting) {
      cells[c]![i] = null;
      const j = jot[c]![i]!;
      if (!j.delete(v)) j.add(v);
      return;
    }
    const row = cells[c]!;
    const other = row.indexOf(v);
    if (other >= 0 && locked.has(`${c} ${other}`)) return;
    if (other >= 0) row[other] = null;
    row[i] = other === i ? null : v;
  };
  const accuse = () => {
    if (cells.some((r) => r.includes(null))) note = S.fill;
    else if (thief < 0) note = S.point;
    else if (thief === p.thief && cells.every((r, c) => r.every((v, i) => v === right[c]![i]))) verdict = { stars: starsFor(wrong), why: S.why(S.names[p.thief]!) };
    else {
      wrong++;
      note = S.no;
      env.beep(180, 160);
      if (wrong >= 3) {
        cells = right.map((r) => [...r]);
        thief = p.thief;
        verdict = { stars: 0, why: S.lost(S.names[p.thief]!) };
      }
    }
  };

  return {
    render(ui) {
      ui.text(S.crime(p.crime), W / 2, 62, 14, '#fde68a', 'center', W - 16, 800);
      const rh = p.n > 4 ? 34 : 38;
      const x0 = 116;
      const cw = (W - x0 - 10) / p.cats.length;
      const top = 78;
      for (let i = 0; i < p.n; i++) {
        const y = top + i * rh;
        const bad = i === thief;
        ui.box(8, y + 2, x0 - 14, rh - 4, 8, bad ? '#b91c1c' : '#5b2c46');
        ui.text(ICONS[0]![i]!, 26, y + rh / 2, 20);
        ui.text(S.names[i]!, 42, y + rh / 2, 14, '#fff', 'left', 44, 800);
        if (bad) ui.text('💎', x0 - 18, y + rh / 2, 14);
        ui.hot(8, y + 2, x0 - 14, rh - 4, () => {
          thief = bad ? -1 : i;
          note = '';
        });
        p.cats.forEach((cat, c) => {
          const x = x0 + c * cw;
          const on = sel.c === c && sel.i === i;
          const lock = locked.has(`${c} ${i}`);
          ui.box(x + 2, y + 2, cw - 4, rh - 4, 6, lock ? '#fcd34d' : '#fdf2f8', on ? '#f472b6' : undefined, 3);
          const v = cells[c]![i];
          if (v !== null && v !== undefined) ui.text(ICONS[cat]![v]!, x + cw / 2, y + rh / 2, 22);
          else {
            const j = [...jot[c]![i]!].sort();
            j.forEach((k, at) => ui.text(ICONS[cat]![k]!, x + cw / 2 + (at - (j.length - 1) / 2) * Math.min(18, (cw - 8) / j.length), y + rh / 2, 12));
          }
          ui.hot(x + 2, y + 2, cw - 4, rh - 4, () => (sel = { c, i }));
        });
      }
      const py = top + p.n * rh + 5;
      ui.btn(8, py, 84, 38, S.notes, () => (noting = !noting), { fill: noting ? '#f472b6' : undefined, ink: noting ? '#3b1d2e' : '#fff', size: 13 });
      const cat = p.cats[sel.c]!;
      const pw = (W - 110) / p.n;
      for (let v = 0; v < p.n; v++) {
        const x = 100 + v * pw;
        const used = cells[sel.c]!.includes(v);
        ui.box(x + 2, py, pw - 4, 38, 8, used ? '#4a2338' : '#7a3b5d');
        ui.g.globalAlpha = used ? 0.45 : 1;
        ui.text(ICONS[cat]![v]!, x + pw / 2, py + 19, 22);
        ui.g.globalAlpha = 1;
        ui.hot(x + 2, py, pw - 4, 38, () => put(v), { key: v + 1 });
      }
      let y = py + 56;
      const size = p.clues.length > 8 ? 11.5 : 12.5;
      said.forEach((s, i) => {
        const from = y;
        ui.g.globalAlpha = done.has(i) ? 0.35 : 1;
        ui.text('•', 12, y, 13, '#f9a8d4');
        y = ui.para(s, 22, y, W - 34, size, '#fce7f3', 'left');
        ui.g.globalAlpha = 1;
        ui.hot(6, from - size * 0.8, W - 12, y - from + 2, () => {
          if (!done.delete(i)) done.add(i);
        });
        y += 4;
      });
      ui.text(note || S.left(3 - wrong), 12, 562, 12, note ? '#fca5a5' : '#f9a8d4', 'left', 190);
      ui.btn(W - 152, 541, 140, 42, S.accuse, accuse, { fill: '#fbbf24', ink: '#3b1d2e', size: 16 });
    },
    restart() {
      cells = cells.map((r, c) => r.map((v, i) => (locked.has(`${c} ${i}`) ? v : null)));
      jot = jot.map((r) => r.map(() => new Set()));
      done.clear();
      note = '';
    },
    hint() {
      for (let c = 0; c < right.length; c++)
        for (let i = 0; i < p.n; i++) {
          const v = right[c]![i]!;
          if (locked.has(`${c} ${i}`) || cells[c]![i] === v) continue;
          const other = cells[c]!.indexOf(v);
          if (other >= 0) cells[c]![other] = null;
          cells[c]![i] = v;
          locked.add(`${c} ${i}`);
          sel = { c, i };
          return true;
        }
      return false;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'alibi',
  theme: { bg: '#3b1d2e', panel: '#5b2c46', accent: '#fbbf24', ink: '#fdf2f8' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
