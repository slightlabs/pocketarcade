import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type G, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { build, BUILDS, COST, count, create, endTurn, income, learn, learning, odds, price, range, reach, result, sail, TECHS, TRUCE, truce, type Build, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  from: number;
  to: number;
  n: number;
}
const WHO = ['#2563eb', '#dc2626', '#9333ea', '#ea580c'];
const OFF = 0;
const radius = (slots: number) => 15 + slots * 2.5;

function mark(g: G, b: Build, x: number, y: number): void {
  if (b === 'port') {
    stroke(g, '#1e293b', 2, x, y - 4, x, y + 4);
    stroke(g, '#1e293b', 2, x - 4, y + 1, x, y + 5, x + 4, y + 1);
  } else if (b === 'yard') {
    stroke(g, '#1e293b', 2.5, x - 5, y + 1, x - 3, y + 5, x + 3, y + 5, x + 5, y + 1);
    stroke(g, '#1e293b', 1.5, x, y + 4, x, y - 5, x + 4, y - 1, x, y - 1);
  } else if (b === 'fort') box(g, x - 4.5, y - 4, 9, 9, 1, '#64748b', '#1e293b', 1.5);
  else {
    box(g, x - 4.5, y - 3, 9, 8, 1, '#a855f7', '#1e293b', 1);
    stroke(g, '#1e293b', 1.5, x, y - 3, x, y + 5);
  }
}

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'archipelago', title: 'Archipelago', colors: ['#0c4a6e', '#082033', '#14638f'], names: S.names, rules: S.rules,
    create: (level, attempt) => {
      const s = create(level, attempt + 1);
      return { ...s, from: s.isles.findIndex((o) => o.owner === 0), to: -1, n: 1 };
    },
    head: (s) => S.head(Math.min(s.turn, s.lv.turns), s.lv.turns),
    result: (s) => {
      const r = result(s);
      return r && { ...r, note: r.won ? S.won(s.turn) : s.winner > 0 || !count(s, 0) ? S.beaten : S.late };
    },
    hots(s, api) {
      const a = s.isles[s.from];
      const out: Hot[] = s.isles.map((o, i): Hot => {
        const r = radius(o.slots);
        const y = o.y + OFF;
        return {
          id: `i${i}`, x: o.x - r, y: y - r, w: r * 2, h: r * 2,
          draw: (g) => {
            const ring = s.from === i ? '#fde047' : s.to === i ? '#fff' : undefined;
            if (!o.seen) {
              disc(g, o.x, y, 15, '#1e5573', '#5b92ad', 1.5);
              fit(g, '?', o.x, y + 1, 20, 18, '#a5d3ea', 'center', 800);
              return;
            }
            disc(g, o.x, y, r, '#f3e2b3', ring, 4);
            disc(g, o.x, y, r - 4, o.gold ? '#d9a520' : '#6fae5c');
            o.built.forEach((b, k) => mark(g, b, o.x + (k - (o.built.length - 1) / 2) * 12, y - 7));
            for (let k = o.built.length; k < o.slots; k++) disc(g, o.x + (k - (o.slots - 1) / 2) * 7, y + r - 6, 1.6, '#3f3a22');
            box(g, o.x - 15, y + 1, 30, 16, 4, o.owner < 0 ? '#475569' : WHO[o.owner]!, '#fff', 1.2);
            fit(g, o.owner === 0 && o.ready < o.ships ? `${o.ready}/${o.ships}` : String(o.ships), o.x, y + 9.5, 26, 13, '#fff', 'center', 800);
          },
          on: () => {
            if (o.owner === 0 && (s.from === i || s.from < 0 || a?.owner !== 0 || !reach(s, s.from, i) || !a.ready || s.to === i)) {
              s.from = i;
              s.to = -1;
              return;
            }
            if (s.from < 0 || a?.owner !== 0) return api.say(S.pick);
            if (!reach(s, s.from, i)) return api.say(S.far);
            if (truce(s, s.from, i)) return api.say(S.peace(TRUCE));
            if (!a.ready) return api.say(S.none);
            s.to = i;
            s.n = a.ready;
          },
        };
      });
      const side = s.sides[0]!;
      TECHS.forEach((t, i) => {
        const has = side.tech.includes(t);
        out.push({ id: t, x: 10 + i * 114, y: 402, w: 111, h: 34, label: has ? `✓ ${S.tech[t]}` : `${S.tech[t]} · ${price(side)}`, fill: '#6b21a8', picked: has, off: !has && side.science < price(side), on: () => {
          if (has) return;
          if (learn(s, 0, t)) api.play('good');
          else api.say(S.science);
        } });
      });
      if (a?.owner === 0 && s.to >= 0) {
        const put = (n: number) => () => (s.n = Math.max(1, Math.min(a.ready, n)));
        out.push({ id: 'less', x: 10, y: 468, w: 70, h: 46, label: '−', on: put(s.n - 1) }, { id: 'more', x: 86, y: 468, w: 70, h: 46, label: '+', on: put(s.n + 1) }, { id: 'all', x: 162, y: 468, w: 70, h: 46, label: S.all, on: put(99) });
        out.push({ id: 'sail', x: 238, y: 468, w: 112, h: 46, label: S.sail(s.n), fill: '#b45309', on: () => {
          const mine = s.isles[s.to]!.owner === 0;
          if (!sail(s, s.from, s.to, s.n)) return;
          const won = s.isles[s.to]!.owner === 0;
          api.play(!won ? 'bad' : mine ? 'move' : 'hit');
          if (!mine) api.say(won ? S.took : S.lost, 1.2);
          s.to = -1;
        } });
      } else if (a?.owner === 0) (['ship', ...BUILDS] as const).forEach((b, i) => {
        const has = b !== 'ship' && a.built.includes(b);
        out.push({ id: b, x: 8 + i * 69.5, y: 468, w: 66, h: 46, label: has ? `✓ ${S.build[b]}` : `${S.build[b]} ${COST[b]}`, picked: has, off: !has && (side.gold < COST[b] || (b === 'ship' ? !a.built.includes('yard') || a.launched > 2 : a.built.length >= a.slots)), on: () => {
          if (has) return;
          if (build(s, s.from, b)) api.play(b === 'ship' ? 'move' : 'good');
          else api.say(side.gold < COST[b] ? S.poor : b === 'ship' ? S.yard : S.room);
        } });
      });
      out.push({ id: 'end', x: 60, y: 572, w: 240, h: 50, label: S.end, fill: '#15803d', on: () => {
        const was = s.isles.filter((o) => o.owner === 0);
        endTurn(s);
        const hit = was.some((o) => o.owner !== 0);
        if (hit) api.say(S.hit);
        api.play(hit ? 'bad' : 'move');
        if (s.isles[s.from]?.owner !== 0) s.from = s.isles.findIndex((o) => o.owner === 0);
        s.to = -1;
      } });
      return out;
    },
    draw(g, s, api) {
      const side = s.sides[0]!;
      ([[S.gold(side.gold, income(s, 0)), '#fde68a'], [S.study(side.science, learning(s, 0)), '#e9d5ff'], [S.isles(count(s, 0), s.lv.hold), '#bfdbfe']] as const).forEach(([t, col], i) => {
        box(g, 10 + i * 114, 46, 111, 22, 6, 'rgba(0,0,0,0.35)');
        fit(g, t, 65 + i * 114, 58, 104, 13, col);
      });
      box(g, 8, 72, W - 16, 324, 10, '#0e7aa8');
      for (let k = 0; k < 14; k++) {
        const x = 24 + ((k * 97) % 310);
        const y = 90 + ((k * 61) % 290) + Math.sin(api.time + k) * 2;
        stroke(g, 'rgba(255,255,255,0.18)', 2, x, y, x + 5, y - 3, x + 10, y, x + 15, y - 3);
      }
      const a = s.isles[s.from];
      if (a?.owner === 0) {
        g.save();
        g.beginPath();
        g.rect(8, 72, W - 16, 324);
        g.clip();
        disc(g, a.x, a.y + OFF, range(s, 0), 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0.35)', 1.5);
        g.restore();
        const t = s.isles[s.to];
        if (t) stroke(g, '#fde047', 4, a.x, a.y + OFF, t.x, t.y + OFF);
      }
      for (const n of s.news) if (n.who && s.isles[n.to]!.seen) {
        const p = s.isles[n.from]!;
        const q = s.isles[n.to]!;
        g.setLineDash([6, 5]);
        stroke(g, WHO[n.who]!, 3, p.x, p.y + OFF, q.x, q.y + OFF);
        g.setLineDash([]);
      }
      let text: string = S.pick;
      let col = '#e0f2fe';
      if (a?.owner === 0) {
        const t = s.isles[s.to];
        text = S.own(a.ready, a.ships, a.built.length, a.slots);
        if (t?.owner === 0) text = S.move;
        else if (t) {
          const o = odds(s, s.from, s.to, s.n);
          const win = o.attack > o.defend;
          text = win ? S.wins : S.loses;
          col = win ? '#86efac' : '#fca5a5';
        }
      }
      fit(g, text, W / 2, 452, 340, 14, col);
      // Everyone's progress towards the goal.
      s.sides.forEach((_, i) => {
        const w = 340 / s.sides.length;
        disc(g, 18 + i * w, 544, 6, WHO[i]!, '#fff', 1.5);
        box(g, 30 + i * w, 539, w - 28, 10, 4, 'rgba(0,0,0,0.4)');
        box(g, 30 + i * w, 539, ((w - 28) * Math.min(count(s, i), s.lv.hold)) / s.lv.hold, 10, 4, WHO[i]!);
      });
      if (s.turn < TRUCE && s.lv.rivals) fit(g, S.peace(TRUCE), W / 2, 526, 300, 12, '#bae6fd');
    },
  };
});
