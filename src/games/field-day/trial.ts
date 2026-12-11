import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { area, between, full, good, inside, makePuzzle, overlap, signsIn, type Rect } from './logic';
import { STRINGS } from './strings';

const CROPS = ['🌽', '🥕', '🍓', '🌻', '🥬', '🍅', '🎃', '🌾', '🫐', '🍉'];
const COL = ['#fde68a', '#fed7aa', '#fecaca', '#fef08a', '#bbf7d0', '#fecdd3', '#fdba74', '#e7e5a3', '#c7d2fe', '#a7f3d0'];

function farm(env: TrialEnv, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  let fields: { r: Rect; id: number; fixed?: boolean }[] = [];
  let count = 0;
  /** Where a field is being drawn from, and to. */
  let from = -1;
  let to = -1;
  let held = false;
  const u = Math.min(340 / p.w, 420 / p.h, 76);
  const x0 = (W - u * p.w) / 2;
  const y0 = 116 + (424 - u * p.h) / 2;
  const cellAt = (x: number, y: number) => {
    const cx = Math.floor((x - x0) / u);
    const cy = Math.floor((y - y0) / u);
    return cx < 0 || cy < 0 || cx >= p.w || cy >= p.h ? -1 : cy * p.w + cx;
  };
  const fieldAt = (c: number) => fields.find((f) => inside(f.r, c % p.w, Math.floor(c / p.w)));

  const commit = (r: Rect) => {
    from = -1;
    const s = signsIn(p, r);
    if (s.length !== 1) return mark(false, s.length ? S.many : S.none);
    if (!good(p, r)) return mark(false, S.size(r.w, r.h, s[0]!));
    if (fields.some((f) => f.fixed && overlap(f.r, r))) return;
    fields = [...fields.filter((f) => !overlap(f.r, r)), { r, id: count++ }];
    env.beep(560, 80);
    if (full(p, fields.map((f) => f.r))) mark(true);
  };
  /** A tap: take up a field, start one, or finish it. */
  const tap = (c: number) => {
    if (from >= 0) return commit(between(p.w, from, c));
    const f = fieldAt(c);
    if (f) {
      if (!f.fixed) fields = fields.filter((q) => q !== f);
      return;
    }
    from = to = c;
    env.beep(400, 30);
  };

  return {
    input(a) {
      if (a.type !== 'pointer') return false;
      const c = cellAt(a.x, a.y);
      if (a.phase === 'down') {
        if (c < 0) return false;
        // A tap that starts a field waits for a second tap or a drag.
        const waiting = from >= 0;
        tap(c);
        held = !waiting && from >= 0;
        return true;
      }
      if (a.phase === 'move') {
        if (from < 0 || c < 0) return held;
        to = c;
        return true;
      }
      const was = held;
      held = false;
      if (was && from >= 0 && to !== from) commit(between(p.w, from, to));
      return was;
    },
    render(ui) {
      const { g } = ui;
      const r = from >= 0 ? between(p.w, from, to) : null;
      ui.text(r ? `${r.w} × ${r.h} = ${area(r)}` : S.drag, W / 2, 92, r ? 26 : 16, '#fff', 'center', W - 30, 800);
      ui.box(x0 - 6, y0 - 6, u * p.w + 12, u * p.h + 12, 10, '#713f12');
      for (let c = 0; c < p.w * p.h; c++) {
        const x = x0 + (c % p.w) * u;
        const y = y0 + Math.floor(c / p.w) * u;
        ui.box(x + 1, y + 1, u - 2, u - 2, 5, (c + Math.floor(c / p.w)) % 2 ? '#84b54a' : '#8fc056');
        ui.hot(x, y, u, u, () => {
          to = c;
          tap(c);
        });
      }
      for (const f of fields) {
        const x = x0 + f.r.x * u;
        const y = y0 + f.r.y * u;
        ui.box(x + 2, y + 2, f.r.w * u - 4, f.r.h * u - 4, 8, COL[f.id % COL.length], f.fixed ? '#eab308' : '#78350f', 4);
        for (let i = 0; i < area(f.r); i++) {
          const c = (f.r.y + Math.floor(i / f.r.w)) * p.w + f.r.x + (i % f.r.w);
          if (!p.signs.has(c)) ui.text(CROPS[f.id % CROPS.length]!, x + ((i % f.r.w) + 0.5) * u, y + (Math.floor(i / f.r.w) + 0.5) * u, u * 0.42);
        }
      }
      if (r) {
        g.globalAlpha = 0.6;
        ui.box(x0 + r.x * u + 2, y0 + r.y * u + 2, r.w * u - 4, r.h * u - 4, 8, '#fff', '#1d4ed8', 4);
        g.globalAlpha = 1;
      }
      for (const [c, n] of p.signs) {
        const x = x0 + ((c % p.w) + 0.5) * u;
        const y = y0 + (Math.floor(c / p.w) + 0.5) * u;
        ui.box(x - u * 0.36, y - u * 0.32, u * 0.72, u * 0.64, 6, '#fffbeb', '#92400e', 2);
        ui.text(String(n), x, y + 1, u * 0.42, '#451a03', 'center', undefined, 900);
      }
    },
    restart() {
      fields = fields.filter((f) => f.fixed);
      from = -1;
    },
    hint() {
      const r = p.answer.find((q) => !fields.some((f) => f.fixed && f.r.x === q.x && f.r.y === q.y));
      if (!r) return false;
      from = -1;
      fields = [...fields.filter((f) => !overlap(f.r, r)), { r, id: count++, fixed: true }];
      if (full(p, fields.map((f) => f.r))) mark(true);
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'field-day',
  theme: { bg: '#3f6b1f', panel: '#365314', accent: '#fde047', ink: '#f7fee7' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, env.level < 14 ? 2 : 1, (_, mark) => farm(env, mark)),
};
