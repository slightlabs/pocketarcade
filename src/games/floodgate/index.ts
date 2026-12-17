import type { GameContext } from '../shared/contract';
import { box, createCampaign, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { create, expected, GATES, nextDay, NOTCH, result, setGate, stored, type State } from './logic';
import { STRINGS } from './strings';

const OFF = 80;

export default (ctx: GameContext) => createCampaign<State>(ctx, (locale): Spec<State> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'floodgate', title: 'Floodgate', colors: ['#1e4b6b', '#0a1a26', '#2b6288'], names: S.names, rules: S.rules,
    create: (level) => create(level),
    head: (s) => S.day(Math.min(s.day + 1, s.lv.turns), s.lv.turns),
    result: (s) => {
      const r = result(s);
      return r && { ...r, note: r.won ? S.won(Math.round(s.harm)) : s.harm > s.lv.harm ? S.harmed : S.dry };
    },
    hots(s, api) {
      const out: Hot[] = [];
      s.places.forEach((p, i) => {
        if (p.kind !== 'dam') return;
        for (const by of [-1, 1] as const) out.push({
          id: `g${i}${by}`, x: by < 0 ? p.x - 66 : p.x + 24, y: p.y + OFF - 2, w: 42, h: 36, label: by < 0 ? '−' : '+', off: by < 0 ? !s.gate[i] : s.gate[i] === GATES,
          on: () => {
            if (setGate(s, i, by)) api.play('move');
          },
        });
      });
      out.push({ id: 'next', x: 60, y: 576, w: 240, h: 50, label: S.next, fill: '#15803d', on: () => {
        const was = s.harm;
        nextDay(s);
        api.play(s.harm > was ? 'bad' : 'move');
      } });
      return out;
    },
    draw(g, s, api) {
      // Forecast: what is far off is only a guess.
      box(g, 10, 44, W - 20, 74, 8, 'rgba(0,0,0,0.3)');
      fit(g, S.rain, 18, 56, 130, 12, '#bae6fd', 'left');
      const bw = (W - 36) / s.lv.turns;
      const top = Math.max(...s.rain);
      s.rain.forEach((r, d) => {
        if (d < s.day) return;
        const x = 18 + d * bw;
        const known = d < s.day + s.lv.sight;
        const h = known ? (r / top) * 34 : 14;
        box(g, x + 1, 102 - h, bw - 3, h, 2, known ? (d === s.day ? '#38bdf8' : '#0ea5e9') : 'rgba(148,163,184,0.3)');
        fit(g, known ? String(r) : '?', x + bw / 2, 110, bw, 11, d === s.day ? '#fff' : '#bae6fd');
      });
      // Rivers first, then what stands on them.
      s.places.forEach((p, i) => {
        const t = s.places[p.to];
        const y1 = p.y + OFF + 10;
        const flow = p.kind === 'dam' ? s.gate[i]! * NOTCH : s.water[i]!;
        const [tx, ty] = t ? [t.x, t.y + OFF - 26] : [p.x, 545];
        const mid = (y1 + ty) / 2 + 16;
        stroke(g, '#0369a1', 8 + flow * 0.6, p.x, y1, p.x, mid, tx, mid, tx, ty);
        stroke(g, '#38bdf8', 2 + flow * 0.4, p.x, y1, p.x, mid, tx, mid, tx, ty);
        if (flow > 0) {
          const k = (api.time * 0.5 + i * 0.3) % 1;
          stroke(g, '#e0f2fe', 3, p.x, y1 + (mid - y1) * k, p.x, y1 + (mid - y1) * k + 4);
        }
      });
      s.places.forEach((p, i) => {
        const y = p.y + OFF;
        const news = s.news.find((n) => n.at === i);
        if (p.kind === 'dam') {
          const full = s.water[i]! / p.size;
          box(g, p.x - 66, y - 46, 132, 42, 6, '#0b2436', full > 0.9 ? '#f87171' : '#94a3b8', 2.5);
          box(g, p.x - 64, y - 6 - 38 * full, 128, 38 * full, 4, full > 0.9 ? '#0284c7' : '#0ea5e9');
          fit(g, `${Math.round(s.water[i]!)} / ${p.size}`, p.x, y - 25, 110, 16, '#fff', 'center', 800);
          box(g, p.x - 22, y - 2, 44, 36, 5, '#475569');
          for (let k = 0; k < GATES; k++) box(g, p.x - 17, y + 25 - k * 8, 34, 6, 1, k < s.gate[i]! ? '#38bdf8' : '#1e293b');
        } else {
          const n = expected(s, i);
          const bad = n > p.size + 0.01;
          box(g, p.x - 66, y - 26, 132, 50, 8, '#2f4a2a', bad ? '#f87171' : '#86efac', 2.5);
          for (let k = 0; k < 4; k++) {
            const x = p.x - 48 + k * 28;
            box(g, x, y - 15, 14, 11, 1, '#f1f5f9');
            g.beginPath();
            g.moveTo(x - 3, y - 14);
            g.lineTo(x + 7, y - 23);
            g.lineTo(x + 17, y - 14);
            g.fillStyle = '#b45309';
            g.fill();
          }
          fit(g, S.soon(Math.round(n), p.size), p.x, y + 11, 124, 13.5, bad ? '#fca5a5' : '#dcfce7');
        }
        if (news) {
          box(g, p.x - 60, y - 64, 120, 20, 5, '#991b1b', '#fff', 1);
          fit(g, news.spill ? S.spill(news.n) : S.flood(news.n), p.x, y - 53, 112, 13);
        }
      });
      const low = stored(s) < s.lv.keep;
      fit(g, S.harm(Math.round(s.harm * 10) / 10, s.lv.harm), 14, 558, 160, 15, s.harm > s.lv.harm / 2 ? '#fca5a5' : '#fff', 'left');
      fit(g, S.keep(stored(s), s.lv.keep), W - 14, 558, 170, 15, low ? '#fde047' : '#86efac', 'right');
    },
  };
});
