import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { create, play, result, route, think, trade, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  pick: number;
  /** Contract whose route is shown. */
  show: number;
  wait: number;
}
const WHO = ['#1d4ed8', '#dc2626', '#15803d', '#9333ea'];
const OFF = -10;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'silk-roads', title: 'Silk Roads', colors: ['#7a4a1e', '#24140a', '#95602c'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), pick: -1, show: 0, wait: 0.7 }),
    head: (s) => S.head(Math.min(s.round, s.lv.turns), s.lv.turns),
    tick(s, dt, api) {
      if (s.over || !s.turn || (s.wait -= dt) > 0) return;
      s.wait = 0.7;
      const road = think(s, s.lv.slip, s.lv.mean);
      play(s, road);
      if (s.pick >= 0 && s.roads[s.pick]!.owner >= 0) s.pick = -1;
      if (road >= 0) api.play('hit');
    },
    result: (s) => {
      const r = result(s);
      return r && { won: r.won, stars: r.won ? r.stars : 0, note: S.won(s.players[0]!.points, Math.max(...s.players.slice(1).map((p) => p.points))) };
    },
    hots(s, api) {
      const you = s.players[0]!;
      const out: Hot[] = s.roads.flatMap((r, i): Hot[] => {
        if (r.owner >= 0) return [];
        const x = (s.towns[r.a]!.x + s.towns[r.b]!.x) / 2;
        const y = (s.towns[r.a]!.y + s.towns[r.b]!.y) / 2 + OFF;
        return [{
          id: `r${i}`, x: x - 15, y: y - 15, w: 30, h: 30, on: () => (s.pick = i),
          draw: (g) => {
            disc(g, x, y, 10, s.pick === i ? '#fde047' : you.coins >= r.len ? '#fffbeb' : '#d6c6a5', '#5b3413', s.pick === i ? 3 : 1.5);
            fit(g, String(r.len), x, y + 1, 18, 14, '#3b210c', 'center', 800);
          },
        }];
      });
      you.contracts.forEach((c, i) => {
        const x = 10 + (i % 2) * 174;
        const y = 440 + Math.floor(i / 2) * 50;
        out.push({
          id: `k${i}`, x, y, w: 166, h: 45, on: () => (s.show = s.show === i ? -1 : i),
          draw: (g) => {
            const r = route(s, 0, c.a, c.b);
            box(g, x, y, 166, 45, 7, c.done ? '#14532d' : r ? '#3b2412' : '#5f1d1d', s.show === i ? '#fde047' : 'rgba(255,255,255,0.25)', s.show === i ? 3 : 1);
            fit(g, `${S.towns[c.a]} – ${S.towns[c.b]}`, x + 8, y + 15, 150, 13.5, '#fff', 'left');
            fit(g, S.pts(c.pays), x + 8, y + 33, 60, 13, '#fde68a', 'left');
            fit(g, c.done ? S.done : r ? S.away(r.cost) : S.shut, x + 158, y + 33, 92, 12.5, c.done ? '#86efac' : r ? '#e7d3b5' : '#fca5a5', 'right');
          },
        });
      });
      const road = s.roads[s.pick];
      const mine = s.turn === 0 && !s.over;
      out.push({ id: 'claim', x: 10, y: 560, w: 166, h: 52, label: road ? S.claim(road.len) : S.pick, fill: '#15803d', off: !mine || !road, on: () => {
        if (!road) return;
        const was = you.contracts.filter((c) => c.done).length;
        if (!play(s, s.pick)) return api.say(S.poor);
        s.pick = -1;
        s.wait = 0.6;
        api.play(you.contracts.filter((c) => c.done).length > was ? 'good' : 'move');
      } });
      out.push({ id: 'trade', x: 184, y: 560, w: 166, h: 52, label: S.trade(trade(s, 0)), off: !mine, on: () => {
        play(s, -1);
        s.wait = 0.6;
        api.play('move');
      } });
      return out;
    },
    draw(g, s, api) {
      const n = s.players.length;
      box(g, 8, 48, W - 16, 352, 10, '#e3c58f');
      const c = s.players[0]!.contracts[s.show];
      const way = c && !c.done ? route(s, 0, c.a, c.b)?.roads : undefined;
      s.roads.forEach((r, i) => {
        const a = s.towns[r.a]!;
        const b = s.towns[r.b]!;
        const line = [a.x, a.y + OFF, b.x, b.y + OFF];
        if (way?.includes(i)) stroke(g, '#fde047', 13, ...line);
        if (r.owner < 0) {
          g.setLineDash([7, 5]);
          stroke(g, '#8a5a2b', 3, ...line);
          g.setLineDash([]);
        } else {
          stroke(g, '#fff', 10, ...line);
          stroke(g, WHO[r.owner]!, 7, ...line);
          if (s.last?.road === i) {
            const k = (api.time * 0.6) % 1;
            disc(g, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + OFF, 4, '#fff');
          }
        }
      });
      s.towns.forEach((t, i) => {
        const on = c && (c.a === i || c.b === i);
        const y = t.y + OFF;
        disc(g, t.x, y, on ? 11 : 8, on ? '#fde047' : '#7c2d12', '#3b210c', 2);
        const w = 72;
        const x = Math.max(8 + w / 2, Math.min(W - 8 - w / 2, t.x));
        g.save();
        g.globalAlpha = 0.75;
        box(g, x - w / 2 + 4, y + 11, w - 8, 12, 3, '#f3dfb8');
        g.restore();
        fit(g, S.towns[i]!, x, y + 18, w - 10, 11, '#3b210c', 'center', 800);
      });
      const bw = (W - 20) / n;
      s.players.forEach((p, i) => {
        const x = 10 + i * bw;
        box(g, x, 404, bw - 4, 31, 6, WHO[i]!, s.turn === i && !s.over ? '#fff' : undefined, 2.5);
        fit(g, i ? S.rival(i) : S.you, x + 6, 413, bw * 0.5, 11.5, '#fff', 'left');
        fit(g, S.pts(p.points), x + bw - 10, 413, bw * 0.42, 12, '#fff', 'right', 800);
        fit(g, `💰 ${p.coins}`, x + 6, 427, bw * 0.5, 12, '#fef3c7', 'left');
        fit(g, p.contracts.map((k) => (k.done ? '●' : '○')).join(''), x + bw - 10, 427, bw * 0.42, 11, '#fff', 'right');
      });
      if (s.turn && !s.over) fit(g, S.wait, W / 2, 548, 300, 13, '#fde68a');
    },
  };
});
