import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { act, can, COST, create, income, nextDay, result, sickTotal, type Act, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  pick: number;
}
const OFF = 14;
const size = (people: number) => 15 + people / 22;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'fever-map', title: 'Fever Map', colors: ['#2b3a55', '#10151f', '#3d5073'], names: S.names, rules: S.rules,
    create: (level) => {
      const s = create(level);
      return { ...s, pick: s.towns.reduce((a, t, i) => (t.sick > s.towns[a]!.sick ? i : a), 0) };
    },
    head: (s) => `${S.day(s.day)} · ${S.dead(Math.round(s.dead), s.lv.limit)}`,
    result: (s) => {
      const r = result(s);
      return r && { won: r.won, stars: r.stars, note: r.won ? `${r.cure ? S.cured : S.won} ${S.dead(Math.round(s.dead), s.lv.limit)}` : S.lost };
    },
    hots(s, api) {
      const out: Hot[] = s.roads.map((r, at) => {
        const a = s.towns[r.a]!;
        const b = s.towns[r.b]!;
        const x = (a.x + b.x) / 2;
        const y = (a.y + b.y) / 2 + OFF;
        return {
          id: `r${at}`, x: x - 15, y: y - 15, w: 30, h: 30,
          draw: (g) => {
            disc(g, x, y, 8, r.shut ? '#b91c1c' : '#334155', '#fff', 1.5);
            if (r.shut) stroke(g, '#fff', 2.5, x - 4, y, x + 4, y);
          },
          on: () => (act(s, { kind: 'road', at }) ? api.play(r.shut ? 'hit' : 'move') : api.say(S.broke)),
        };
      });
      s.towns.forEach((t, i) => {
        const r = size(t.people);
        const y = t.y + OFF;
        out.push({
          id: `t${i}`, x: t.x - r, y: y - r, w: r * 2, h: r * 2,
          draw: (g) => {
            const part = t.sick / t.people;
            const safe = t.safe / t.people;
            disc(g, t.x, y, r, '#e2e8f0', i === s.pick ? '#fde047' : '#0f172a', i === s.pick ? 4 : 2);
            // The ring fills red for the sick and green for the safe.
            g.lineWidth = 6;
            for (const [from, share, col] of [[0, part, '#dc2626'], [part, safe, '#16a34a']] as const) {
              g.beginPath();
              g.strokeStyle = col;
              g.arc(t.x, y, r - 4, -Math.PI / 2 + from * Math.PI * 2, -Math.PI / 2 + (from + share) * Math.PI * 2);
              if (share > 0.005) g.stroke();
            }
            fit(g, String(Math.ceil(t.sick)), t.x, y + 1, r * 1.3, 15, t.sick ? '#b91c1c' : '#475569', 'center', 800);
            for (let k = 0; k < t.clinics; k++) {
              box(g, t.x - 7 + (k - (t.clinics - 1) / 2) * 15, y + r - 5, 13, 13, 3, '#fff', '#0369a1', 1.5);
              fit(g, '+', t.x - 0.5 + (k - (t.clinics - 1) / 2) * 15, y + r + 2, 12, 14, '#0369a1', 'center', 900);
            }
          },
          on: () => (s.pick = i),
        });
      });
      const go = (a: Exclude<Act, { kind: 'road' }>, id: string, label: string, x: number, y: number, w: number): Hot => ({
        id, label, x, y, w, h: 48, fill: '#0369a1', off: !can(s, a), on: () => (act(s, a) ? api.play('good') : api.say(s.money < COST[a.kind] ? S.poor : S.full)),
      });
      out.push(go({ kind: 'clinic', at: s.pick }, 'clinic', S.clinic, 10, 504, 166), go({ kind: 'vaccine', at: s.pick }, 'vaccine', S.vaccine, 184, 504, 166), go({ kind: 'lab' }, 'lab', S.lab(s.labs), 10, 560, 166));
      out.push({ id: 'next', x: 184, y: 560, w: 166, h: 48, label: S.next, fill: '#15803d', on: () => {
        const was = sickTotal(s);
        nextDay(s);
        api.play(sickTotal(s) > was ? 'bad' : 'move');
      } });
      return out;
    },
    draw(g, s, api) {
      box(g, 8, 46, W - 16, 344, 10, '#48614f');
      for (const r of s.roads) {
        const a = s.towns[r.a]!;
        const b = s.towns[r.b]!;
        g.setLineDash(r.shut ? [5, 7] : []);
        stroke(g, r.shut ? '#94a3b8' : '#e7d9b4', r.shut ? 3 : 6, a.x, a.y + OFF, b.x, b.y + OFF);
        g.setLineDash([]);
        // Dots run along roads that carry the fever.
        if (!r.shut) for (const [p, q] of [[a, b], [b, a]] as const) if (p.sick >= 1) {
          const k = (api.time * 0.35 + p.x) % 1;
          disc(g, p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k + OFF, 3, '#dc2626');
        }
      }
      ([[S.sick(Math.ceil(sickTotal(s))), '#fca5a5'], [`💰 ${S.money(s.money, income(s))}`, '#fde68a'], [S.cure(Math.round(s.cure)), '#86efac']] as const).forEach(([t, col], i) => {
        box(g, 10 + i * 114, 400, 111, 34, 8, 'rgba(0,0,0,0.35)');
        fit(g, t, 65 + i * 114, 418, 103, 15, col);
      });
      box(g, 120 + 114, 428, (111 * s.cure) / 100, 5, 2, '#22c55e');
      const t = s.towns[s.pick]!;
      fit(g, S.info(Math.round(t.people), Math.ceil(t.sick), Math.floor(t.safe)), W / 2, 456, 336, 16);
      fit(g, S.pick, W / 2, 482, 336, 13, '#94a3b8');
    },
  };
});
