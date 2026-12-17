import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { check, CHECK, clue, create, decoy, DECOY, HOME, income, linked, moves, nextDay, open, recruit, result, step, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  pick: number;
  marks: Set<number>;
}
const OFF = 23;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'shadow-network', title: 'Shadow Network', colors: ['#263238', '#0c1114', '#3f545e'], names: S.names, rules: S.rules,
    create: (level) => ({ ...create(level), pick: -1, marks: new Set() }),
    head: (s) => S.head(Math.min(s.day, s.lv.days), s.lv.days),
    result: (s) => {
      const r = result(s);
      return r && { won: r.won, stars: r.stars, note: r.why === 'done' ? S.won(s.day) : S[r.why] };
    },
    hots(s, api) {
      const l = linked(s);
      const out: Hot[] = s.people.map((p, i): Hot => {
        const y = p.y + OFF;
        return {
          id: `p${i}`, x: p.x - 18, y: y - 18, w: 36, h: 36,
          on: () => {
            if (s.pick === i && !p.known) {
              if (!s.marks.delete(i)) s.marks.add(i);
            }
            s.pick = i;
          },
          draw: (g) => {
            const bad = p.known && p.trap;
            const fill = i === HOME ? '#0f766e' : p.mine ? (l.has(i) ? '#2563eb' : '#64748b') : bad ? '#b91c1c' : p.known ? '#4d7c5a' : '#546e7a';
            disc(g, p.x, y, 16, fill, s.pick === i ? '#fde047' : p.mine ? '#fff' : 'rgba(255,255,255,0.45)', s.pick === i ? 4 : p.mine ? 2.5 : 1.5);
            if (i === HOME) {
              g.beginPath();
              g.moveTo(p.x - 9, y);
              g.lineTo(p.x, y - 9);
              g.lineTo(p.x + 9, y);
              g.lineTo(p.x + 6, y);
              g.lineTo(p.x + 6, y + 7);
              g.lineTo(p.x - 6, y + 7);
              g.lineTo(p.x - 6, y);
              g.closePath();
              g.fillStyle = '#fff';
              g.fill();
              fit(g, String(clue(s, i)), p.x, y + 2, 12, 11, '#0f766e', 'center', 900);
            } else if (p.mine) fit(g, String(clue(s, i)), p.x, y + 1, 24, 20, '#fff', 'center', 900);
            else if (bad) {
              stroke(g, '#fff', 3.5, p.x - 6, y - 6, p.x + 6, y + 6);
              stroke(g, '#fff', 3.5, p.x + 6, y - 6, p.x - 6, y + 6);
            } else {
              disc(g, p.x, y - 4, 4.5, '#e2e8f0');
              g.beginPath();
              g.arc(p.x, y + 9, 8, Math.PI, 0);
              g.fillStyle = '#e2e8f0';
              g.fill();
              box(g, p.x - 7, y + 10, 14, 11, 3, '#111827');
              fit(g, String(p.price), p.x, y + 16, 12, 11, '#fde68a', 'center', 800);
            }
            if (p.kind === 'target') fit(g, '★', p.x + 13, y - 12, 20, 21, '#fde047', 'center', 900);
            if (p.kind === 'banker' && !bad) {
              disc(g, p.x + 13, y - 12, 7, '#fbbf24', '#78350f', 1.5);
              fit(g, '2', p.x + 13, y - 11, 10, 10, '#78350f', 'center', 900);
            }
            if (s.marks.has(i) && !p.known) fit(g, '!', p.x - 14, y - 11, 14, 22, '#f87171', 'center', 900);
          },
        };
      });
      const p = s.people[s.pick];
      const can = !!p && open(s, s.pick);
      const why = () => (!p ? S.pick : s.hunter === s.pick ? S.here : !can ? S.cut : S.poor);
      out.push({ id: 'recruit', x: 10, y: 482, w: 166, h: 46, label: p && !p.mine ? S.recruit(p.price) : S.join, fill: '#1d4ed8', off: !can || s.cash < p.price, on: () => {
        if (!recruit(s, s.pick)) return api.say(why());
        const bad = s.news?.kind === 'trap';
        if (bad) api.say(S.trap);
        api.play(bad ? 'bad' : 'good');
      } });
      out.push({ id: 'check', x: 184, y: 482, w: 166, h: 46, label: S.check, off: !can || p.known || s.cash < CHECK, on: () => {
        if (check(s, s.pick)) api.play(s.people[s.pick]!.trap ? 'hit' : 'good');
        else if (p && !p.known) api.say(why());
      } });
      out.push({ id: 'next', x: s.hunter < 0 ? 60 : 184, y: 540, w: s.hunter < 0 ? 240 : 166, h: 50, label: S.next, fill: '#15803d', on: () => {
        nextDay(s);
        const bad = s.news?.kind === 'caught';
        if (bad) api.say(S.caught);
        api.play(bad ? 'bad' : 'move');
      } });
      if (s.hunter >= 0) out.push({ id: 'decoy', x: 10, y: 540, w: 166, h: 50, label: S.decoy, off: !p || s.pick === HOME || s.pick === s.hunter || s.cash < DECOY, on: () => (decoy(s, s.pick) ? api.play('move') : api.say(p ? S.poor : S.pick)) });
      return out;
    },
    draw(g, s) {
      const l = linked(s);
      const stars = s.people.flatMap((p, i) => (p.kind === 'target' ? [i] : []));
      ([[S.cash(s.cash, income(s)), '#fde68a'], [S.alarms(s.woken, s.lv.alarms + 1), s.woken ? '#fca5a5' : '#e2e8f0'], [S.stars(stars.filter((i) => l.has(i)).length, stars.length), '#fde047']] as const).forEach(([t, col], i) => {
        box(g, 10 + i * 114, 46, 111, 22, 6, 'rgba(0,0,0,0.35)');
        fit(g, t, 65 + i * 114, 58, 104, 13, col);
      });
      for (const [a, b] of s.links) {
        const p = s.people[a]!;
        const q = s.people[b]!;
        const on = l.has(a) && l.has(b);
        stroke(g, on ? '#60a5fa' : 'rgba(255,255,255,0.25)', on ? 5 : 2, p.x, p.y + OFF, q.x, q.y + OFF);
      }
      const p = s.people[s.pick];
      const text = !p ? S.pick : s.pick === HOME ? S.who.home : p.mine ? S.who.mine(clue(s, s.pick)) : p.known && p.trap ? S.who.trap : p.kind === 'target' ? S.who.target : p.kind === 'banker' ? S.who.banker : p.known ? S.who.safe : S.who.plain;
      box(g, 10, 438, W - 20, 34, 8, 'rgba(0,0,0,0.35)');
      fit(g, text, W / 2, 456, 326, 15);
    },
    over(g, s, api) {
      if (s.hunter < 0) return;
      const h = s.people[s.hunter]!;
      const to = step(s);
      if (to >= 0) {
        const t = s.people[to]!;
        g.setLineDash(moves(s) ? [] : [5, 5]);
        stroke(g, '#ef4444', 4, h.x, h.y + OFF, h.x + (t.x - h.x) * 0.68, h.y + OFF + (t.y - h.y) * 0.68);
        g.setLineDash([]);
      }
      if (s.lure) {
        const t = s.people[s.lure.at]!;
        g.beginPath();
        g.arc(t.x, t.y + OFF, 21 + Math.sin(api.time * 5) * 2, 0, 7);
        g.lineWidth = 2.5;
        g.strokeStyle = '#fb923c';
        g.stroke();
      }
      const y = h.y + OFF - 8;
      disc(g, h.x, y + 4, 10, '#fcd9b6', '#111827', 2);
      box(g, h.x - 14, y - 4, 28, 5, 2, '#111827');
      box(g, h.x - 8, y - 14, 16, 11, 3, '#111827', '#ef4444', 1.5);
    },
  };
});
