import type { GameContext } from '../shared/contract';
import { box, createCampaign, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { act, allSeats, COST, create, endWeek, lead, need, result, seats, type Act, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  pick: number;
}
const TINT = ['#f97316', '#22d3ee', '#facc15', '#c084fc'];
const YOU = '#2563eb';
const FOE = '#dc2626';
const spot = (i: number) => ({ x: 10 + (i % 3) * 115, y: 94 + Math.floor(i / 3) * 70 });

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'majority', title: 'Majority', colors: ['#26365f', '#0e1428', '#3a4f86'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), pick: 0 }),
    head: (s) => S.head(s.week, s.lv.weeks),
    result: (s) => {
      const r = result(s);
      return r && { won: r.won, stars: r.won ? r.stars : 0, note: S.won(seats(s), allSeats(s)) };
    },
    hots(s, api) {
      const go = (a: Act) => () => {
        const was = seats(s);
        if (!act(s, a)) return api.say(S.poor);
        api.play(seats(s) > was ? 'good' : 'move');
      };
      const out: Hot[] = s.places.map((p, i): Hot => {
        const { x, y } = spot(i);
        return {
          id: `p${i}`, x, y, w: 110, h: 65, on: () => (s.pick = i),
          draw: (g) => {
            const v = lead(s, i);
            const close = Math.abs(v) < 5;
            box(g, x, y, 110, 65, 8, v > 0 ? (close ? '#3b5fb3' : '#1d4ed8') : close ? '#a34a4a' : '#b91c1c', s.pick === i ? '#fde047' : 'rgba(255,255,255,0.25)', s.pick === i ? 4 : 1);
            fit(g, String(p.seats), x + 26, y + 22, 40, 27, '#fff', 'center', 900);
            fit(g, `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`, x + 100, y + 18, 54, 16, '#fff', 'right', 800);
            // Lead on a scale, so close districts stand out.
            box(g, x + 50, y + 32, 50, 5, 2, 'rgba(0,0,0,0.35)');
            box(g, x + 73 + Math.max(-23, Math.min(23, v * 1.4)), y + 29, 4, 11, 2, '#fff');
            let at = x + 8;
            p.mix.forEach((m, k) => {
              box(g, at, y + 47, m * 94, 10, 1, TINT[k]!);
              at += m * 94;
            });
          },
        };
      });
      const b = (id: string, x: number, y: number, w: number, label: string, a: Act) => out.push({ id, x, y, w, h: 44, label, off: s.money < COST[a.kind], on: go(a) });
      b('rally', 10, 420, 166, S.rally, { kind: 'rally', at: s.pick });
      b('doors', 184, 420, 166, S.doors, { kind: 'doors', at: s.pick });
      S.groups.forEach((n, at) => b(`a${at}`, 10 + at * 86, 492, 82, n, { kind: 'ad', at }));
      out.push({ id: 'end', x: 60, y: 572, w: 240, h: 50, label: s.week === s.lv.weeks ? S.vote : S.end, fill: '#15803d', on: () => {
        endWeek(s);
        api.play('hit');
      } });
      return out;
    },
    draw(g, s) {
      const all = allSeats(s);
      const mine = seats(s);
      box(g, 10, 50, W - 20, 14, 5, FOE);
      box(g, 10, 50, ((W - 20) * mine) / all, 14, 5, YOU);
      stroke(g, '#fff', 3, W / 2, 46, W / 2, 68);
      fit(g, S.seats(mine, need(s)), 14, 80, 220, 15, mine >= need(s) ? '#93c5fd' : '#fff', 'left', 800);
      fit(g, S.funds(s.money), W - 14, 80, 90, 17, '#fde68a', 'right', 800);
      // What the rival did last week, on the map.
      s.news.forEach((a, k) => {
        if (a.kind === 'ad') return;
        const { x, y } = spot(a.at);
        const n = s.news.slice(0, k).filter((o) => o.kind !== 'ad' && o.at === a.at).length;
        box(g, x + 46 - n * 9, y - 4, 7, 12, 2, '#fff', FOE, 2);
      });
      const bottom = spot(s.places.length - 1).y + 65;
      if (bottom < 350) fit(g, S.quiet, W / 2, (bottom + 400) / 2, 330, 14, '#a5b4fc');
      const ads = s.news.filter((a) => a.kind === 'ad').map((a) => S.groups[a.at]!);
      fit(g, ads.length ? `${S.rival} ${ads.join(', ')}` : '', W / 2, 397, 336, 13, '#fca5a5');
      fit(g, S.ad, 12, 478, 200, 13, '#cbd5e1', 'left');
      s.mood.forEach((m, k) => {
        box(g, 10 + k * 86, 540, 82, 20, 4, TINT[k]!);
        fit(g, `${m < -0.05 ? '−' : '+'}${Math.abs(m).toFixed(1)}`, 51 + k * 86, 551, 76, 13, '#111827', 'center', 800);
      });
    },
  };
});
