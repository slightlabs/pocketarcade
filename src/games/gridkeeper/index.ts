import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { ask, broken, create, HABIT, LAKE, PLANTS, preview, range, result, run, SLOTS, STEP, turns, type State } from './logic';
import { STRINGS } from './strings';

const COL = { coal: '#78716c', gas: '#f97316', hydro: '#0ea5e9', wind: '#5eead4', sun: '#fde047' };
const BOX = { x: 14, y: 80, w: 332, h: 128 };

export default (ctx: GameContext) => createCampaign<State>(ctx, (locale): Spec<State> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'gridkeeper', title: 'Gridkeeper', colors: ['#27304f', '#0d1120', '#39456f'], names: S.names, rules: S.rules,
    create: (level) => create(level),
    head: (s) => {
      const t = Math.min(s.turn, turns(s.lv) - 1);
      return S.head(Math.floor(t / SLOTS) + 1, `${String((t % SLOTS) * 3).padStart(2, '0')}:00`);
    },
    result: (s) => {
      const r = result(s);
      return r && { ...r, note: r.won ? S.won(s.money, s.dark) : s.dark > s.lv.dark ? S.lost : S.poor(s.money) };
    },
    hots(s, api) {
      const out: Hot[] = [];
      if (s.turn >= turns(s.lv)) return out;
      PLANTS.filter((p) => s.lv[p]).forEach((p, i) => {
        const y = 250 + i * 58;
        const [lo, hi] = range(s, p);
        for (const by of [-1, 1] as const) out.push({ id: `${p}${by}`, x: by < 0 ? 196 : 300, y: y + 4, w: 46, h: 44, label: by < 0 ? '−' : '+', off: by < 0 ? s.set[p] - STEP < lo : s.set[p] + STEP > hi, on: () => {
          if (ask(s, p, by)) api.play('move');
          else api.say(broken(s, p) ? S.fault : S.limit, 1.5);
        } });
      });
      out.push({ id: 'run', x: 60, y: 572, w: 240, h: 54, label: S.run, fill: '#15803d', on: () => api.play(run(s).short > 0 ? 'bad' : 'good') });
      return out;
    },
    draw(g, s) {
      fit(g, S.money(s.money, s.lv.goal), 14, 60, 160, 16, s.money >= s.lv.goal ? '#86efac' : '#fde68a', 'left');
      fit(g, S.dark(s.dark, s.lv.dark), W - 14, 60, 160, 16, s.dark ? '#fca5a5' : '#e2e8f0', 'right');
      // A day and a half of forecast, starting with the turn to play.
      const { x, y, w, h } = BOX;
      box(g, x, y, w, h, 8, '#0a0e1c', '#39456f');
      const n = turns(s.lv);
      const last = Math.min(n, s.turn + 12);
      const bw = w / 12;
      const top = Math.max(...s.need) * 1.12;
      const up = (v: number) => y + h - 16 - (v / top) * (h - 24);
      for (let t = s.turn; t < last; t++) {
        const bx = x + (t - s.turn) * bw;
        if (t === s.turn) box(g, bx + 1, y + 2, bw - 2, h - 4, 4, 'rgba(253,224,71,0.16)');
        box(g, bx + 3, up(s.wind[t]!), bw - 6, up(0) - up(s.wind[t]!), 1, COL.wind);
        box(g, bx + 3, up(s.wind[t]! + s.sun[t]!), bw - 6, up(s.wind[t]!) - up(s.wind[t]! + s.sun[t]!), 1, COL.sun);
        if (t % SLOTS === 0 && t > s.turn) stroke(g, '#39456f', 1.5, bx, y + 3, bx, y + h - 3);
        fit(g, String((t % SLOTS) * 3), bx + bw / 2, y + h - 7, bw, 11, '#94a3b8');
        if (s.lv.fault && broken(s, s.lv.fault[0], t)) fit(g, '⚠', bx + bw / 2, y + 12, bw, 13, '#fca5a5');
      }
      stroke(g, '#fff', 2.5, ...Array.from({ length: last - s.turn }, (_, k) => [x + (k + 0.5) * bw, up(s.need[s.turn + k]!)]).flat());
      for (let t = s.turn; t < last; t++) fit(g, String(s.need[t]), x + (t - s.turn + 0.5) * bw, up(s.need[t]!) - 9, bw, 10.5, '#fff');
      const f = s.lv.fault;
      const soon = f && f[1] > s.turn && f[1] - s.turn <= 4;
      if (soon) fit(g, S.warn(S.plants[f[0]], f[1] - s.turn), W / 2, 226, 330, 14, '#fca5a5');
      else ([[S.need, '#fff'], [S.wind, COL.wind], [S.sun, COL.sun]] as const).forEach(([t, col], i) => {
        disc(g, 60 + i * 100, 226, 5, col);
        fit(g, t, 70 + i * 100, 227, 80, 13, '#cbd5e1', 'left');
      });
      if (s.turn >= n) return;
      PLANTS.filter((p) => s.lv[p]).forEach((p, i) => {
        const py = 250 + i * 58;
        const dead = broken(s, p);
        box(g, 10, py, W - 20, 52, 9, 'rgba(0,0,0,0.3)', dead ? '#f87171' : undefined);
        box(g, 18, py + 8, 9, 36, 3, COL[p]);
        fit(g, S.plants[p], 36, py + 18, 80, 16, '#fff', 'left');
        fit(g, dead ? S.fault : p === 'hydro' ? S.lake(Math.round(s.lake)) : S.each(HABIT[p].cost), 36, py + 37, 80, 12, dead ? '#fca5a5' : '#cbd5e1', 'left');
        // Where it runs now, and how far it can go this turn.
        const [lo, hi] = range(s, p);
        const bx = 122;
        box(g, bx, py + 22, 66, 10, 4, '#1e293b');
        box(g, bx + (66 * lo) / s.lv[p], py + 22, Math.max(2, (66 * (hi - lo)) / s.lv[p]), 10, 4, 'rgba(255,255,255,0.3)');
        box(g, bx + (66 * s.set[p]) / s.lv[p] - 2, py + 17, 5, 20, 2, '#fde047');
        fit(g, String(s.set[p]), 271, py + 27, 50, 19, '#fde68a', 'center', 800);
      });
      const r = preview(s);
      const y2 = 440;
      const all = r.need;
      const have = r.made + r.wind + r.sun - Math.min(0, r.stored);
      box(g, 10, y2, W - 20, 122, 9, 'rgba(0,0,0,0.3)');
      fit(g, S.need, 20, y2 + 18, 70, 13, '#cbd5e1', 'left');
      fit(g, S.have, 20, y2 + 44, 70, 13, '#cbd5e1', 'left');
      const px = (v: number) => (v / Math.max(all, have, 1)) * 200;
      box(g, 94, y2 + 9, px(all), 18, 3, '#e2e8f0');
      fit(g, String(all), W - 20, y2 + 18, 40, 14, '#fff', 'right');
      let sx = 94;
      for (const [v, col] of [[s.set.coal, COL.coal], [s.set.gas, COL.gas], [s.set.hydro, COL.hydro], [r.wind, COL.wind], [r.sun, COL.sun], [Math.max(0, -r.stored), '#a78bfa']] as const) if (v > 0) {
        box(g, sx, y2 + 35, px(v) - 0.5, 18, 2, col);
        sx += px(v);
      }
      fit(g, String(Math.round(have)), W - 20, y2 + 44, 40, 14, '#fff', 'right');
      const gap = Math.round(have - all);
      fit(g, r.short > 0 ? S.short(Math.round(r.short)) : gap ? S.spare(gap) : S.even, 20, y2 + 76, 150, 17, r.short > 0 ? '#fca5a5' : '#86efac', 'left', 800);
      fit(g, S.earn(r.earned), W - 20, y2 + 76, 150, 17, r.earned < 0 ? '#fca5a5' : '#fde68a', 'right', 800);
      if (s.lv.store) {
        fit(g, S.store(Math.round(s.store), s.lv.store), 20, y2 + 104, 130, 13, '#ddd6fe', 'left');
        box(g, 160, y2 + 98, 170, 12, 4, '#1e293b');
        box(g, 160, y2 + 98, (170 * s.store) / s.lv.store, 12, 4, '#a78bfa');
      }
      if (s.lv.hydro) box(g, 36, 250 + PLANTS.filter((p) => s.lv[p]).indexOf('hydro') * 58 + 45, (80 * s.lake) / LAKE, 3, 1, COL.hydro);
    },
  };
});
