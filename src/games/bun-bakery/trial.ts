import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { digits, makeOrder, neat, open, pack, SIZE, total, wanted, type Pile } from './logic';
import { STRINGS } from './strings';

/** A crate, a tray or a bun, about `s` across. */
function bake(ui: Ui, place: number, x: number, y: number, s: number): void {
  const { g } = ui;
  if (place === 2) {
    g.fillStyle = '#d97706';
    g.beginPath();
    g.ellipse(x, y, s / 2, s * 0.42, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fcd34d';
    g.beginPath();
    g.ellipse(x, y - s * 0.1, s * 0.4, s * 0.25, 0, 0, Math.PI * 2);
    g.fill();
    return;
  }
  const cols = place ? 10 : 10;
  const rows = place ? 1 : 10;
  const w = s;
  const h = place ? s * 0.16 : s * 0.62;
  ui.box(x - w / 2, y - h / 2, w, h, 3, place ? '#94a3b8' : '#854d0e');
  g.fillStyle = '#fbbf24';
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      g.beginPath();
      g.ellipse(x - w / 2 + ((c + 0.5) * w) / cols, y - h / 2 + ((r + 0.5) * h) / rows, (w / cols) * 0.4, (h / rows) * 0.38, 0, 0, Math.PI * 2);
      g.fill();
    }
}

function order(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const o = makeOrder(env.rng, env.level, i);
  const n = wanted(o);
  let box: Pile = [0, 0, 0];
  let shelf: Pile | null = o.shelf && [...o.shelf];
  const places = o.places === 3 ? [0, 1, 2] : [1, 2];

  const move = (place: number, by: 1 | -1) => {
    if (by < 0 && !box[place]) return;
    if (by > 0 && ((shelf && !shelf[place]) || box[place]! >= 19)) return;
    box[place]! += by;
    if (shelf) shelf[place]! -= by;
    env.beep(by > 0 ? 440 : 330, 40);
  };
  const serve = () => {
    const t = total(box);
    if (t !== n) return mark(false, t < n ? S.more : S.less);
    if (!neat(box, o.places)) return mark(false, S.neat);
    mark(true, o.mode === 'add' ? `${o.asks.join(' + ')} = ${n}` : o.shelf ? `${total(o.shelf)} − ${n} = ${total(o.shelf) - n}` : undefined);
  };

  return {
    render(ui) {
      ui.box(14, 74, W - 28, 50, 12, '#fffbeb');
      ui.text(S.ask[o.mode], 26, 99, 15, '#92400e', 'left', 130);
      ui.text(o.asks.join(' + '), W - 26, 99, 30, '#451a03', 'right', 190, 900);
      // The box, a column for each size.
      const cw = (W - 28) / places.length;
      ui.box(14, 132, W - 28, 196, 12, '#fef3c7', '#b45309', 3);
      places.forEach((place, k) => {
        const x = 14 + cw * (k + 0.5);
        if (k) {
          ui.g.fillStyle = 'rgba(180,83,9,0.25)';
          ui.g.fillRect(14 + cw * k - 1, 140, 2, 180);
        }
        const c = box[place]!;
        const two = c > 10 || place === 0 ? 2 : place === 2 ? 2 : 1;
        for (let j = 0; j < c; j++) {
          const rows = Math.ceil(Math.max(c, 10) / two);
          const cx = x + (two > 1 ? (j % 2 ? 1 : -1) * cw * 0.21 : 0);
          const cy = 154 + Math.floor(j / two) * Math.min(place === 0 ? 30 : 27, 136 / Math.max(1, rows - 1));
          bake(ui, place, cx, cy, place === 2 ? Math.min(25, 130 / rows) : place === 1 ? (two > 1 ? cw * 0.38 : Math.min(80, cw * 0.7)) : 38);
        }
        ui.text(String(c), x, 313, 20, '#92400e', 'center', undefined, 900);
        ui.hot(14 + cw * k + 4, 138, cw - 8, 186, () => move(place, -1), { off: !c });
      });
      // The shelf.
      if (shelf) ui.text(S.shelf, 20, 344, 12, '#fed7aa', 'left');
      places.forEach((place, k) => {
        const x = 14 + cw * (k + 0.5);
        const none = !!shelf && !shelf[place];
        ui.g.globalAlpha = none ? 0.4 : 1;
        ui.btn(14 + cw * k + 5, 352, cw - 10, 82, '', () => move(place, 1), { fill: '#b45309', off: none });
        bake(ui, place, x, 382, place === 2 ? 34 : Math.min(84, cw - 26));
        ui.text(shelf ? `${SIZE[place]!}  ×${shelf[place]!}` : `+${SIZE[place]!}`, x, 419, 16, '#fff', 'center', undefined, 900);
        ui.g.globalAlpha = 1;
        if (shelf && place < 2)
          ui.btn(14 + cw * k + 5, 440, cw - 10, 40, S.open, () => {
            const q = open(shelf!, place as 0 | 1);
            if (q) shelf = q;
            env.beep(260, 80);
          }, { off: !shelf[place], size: 14 });
        if (o.mode === 'add' && (place === 2 || (place === 1 && o.places === 3)))
          ui.btn(14 + cw * k + 5, 440, cw - 10, 40, S.pack, () => {
            const q = pack(box, place as 1 | 2);
            if (q) box = q;
            env.beep(620, 80);
          }, { off: box[place]! < 10, size: 14, fill: box[place]! >= 10 ? '#16a34a' : undefined });
      });
      ui.btn(80, 490, W - 160, 52, S.serve, serve, { fill: '#16a34a', size: 20 });
    },
    restart() {
      box = [0, 0, 0];
      shelf = o.shelf && [...o.shelf];
    },
    hint() {
      const need = digits(n);
      const k = places.find((q) => box[q] !== need[q]);
      if (k === undefined) return false;
      if (shelf) {
        // Lay out the shelf so that the order can simply be lifted off.
        const all = digits(total(shelf) + total(box));
        while (all[2] < need[2]) Object.assign(all, open(all, all[1] ? 1 : 0) ?? all);
        while (all[1] < need[1]) Object.assign(all, open(all, 0) ?? all);
        box = [0, 0, 0];
        shelf = all;
        for (const q of places.filter((r) => r <= k)) for (let j = 0; j < need[q]!; j++) move(q, 1);
        return true;
      }
      box[k] = need[k]!;
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'bun-bakery',
  theme: { bg: '#7c2d12', panel: '#9a3412', accent: '#fcd34d', ink: '#fff7ed' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, env.level < 9 ? 4 : 3, (i, mark) => order(env, i, mark)),
};
