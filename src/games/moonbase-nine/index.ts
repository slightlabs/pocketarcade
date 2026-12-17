import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type G, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { beds, BOULDER, build, COST, count, create, ICE, KINDS, met, N, nextDay, result, RIDGE, scrap, toggle, VEIN, type Kind, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  pick: Kind;
  /** A standing building being looked at, or -1. */
  at: number;
}
const U = 56;
const X0 = 40;
const Y0 = 118;

function building(g: G, kind: Kind, x: number, y: number, k: number): void {
  const ink = '#0f172a';
  if (kind === 'solar') {
    box(g, x - 15 * k, y - 10 * k, 30 * k, 18 * k, 2, '#1d4ed8', '#e2e8f0', 2 * k);
    stroke(g, '#93c5fd', 1.2 * k, x - 5 * k, y - 9 * k, x - 5 * k, y + 7 * k);
    stroke(g, '#93c5fd', 1.2 * k, x + 5 * k, y - 9 * k, x + 5 * k, y + 7 * k);
    stroke(g, '#e2e8f0', 3 * k, x, y + 8 * k, x, y + 15 * k);
  } else if (kind === 'drill') {
    stroke(g, '#e2e8f0', 3 * k, x - 11 * k, y + 13 * k, x, y - 14 * k, x + 11 * k, y + 13 * k);
    stroke(g, '#67e8f9', 4 * k, x, y - 8 * k, x, y + 14 * k);
  } else if (kind === 'farm') {
    box(g, x - 15 * k, y - 8 * k, 30 * k, 21 * k, 8 * k, '#bbf7d0', ink, 1.5 * k);
    for (const o of [-8, 0, 8]) {
      stroke(g, '#15803d', 2 * k, x + o * k, y + 10 * k, x + o * k, y);
      disc(g, x + o * k, y - 1 * k, 3.5 * k, '#22c55e');
    }
  } else if (kind === 'mine') {
    box(g, x - 14 * k, y - 4 * k, 28 * k, 17 * k, 3 * k, '#f59e0b', ink, 1.5 * k);
    box(g, x - 6 * k, y + 1 * k, 12 * k, 12 * k, 5 * k, ink);
    stroke(g, '#e2e8f0', 3 * k, x - 10 * k, y - 4 * k, x, y - 14 * k, x + 10 * k, y - 4 * k);
  } else if (kind === 'dome') {
    g.beginPath();
    g.arc(x, y + 10 * k, 16 * k, Math.PI, 0);
    g.closePath();
    g.fillStyle = '#e0f2fe';
    g.fill();
    g.lineWidth = 2 * k;
    g.strokeStyle = '#0369a1';
    g.stroke();
    for (const o of [-8, 0, 8]) box(g, x + (o - 2.5) * k, y + 1 * k, 5 * k, 5 * k, 1, '#fbbf24');
  } else if (kind === 'lab') {
    g.beginPath();
    g.moveTo(x - 4 * k, y - 14 * k);
    g.lineTo(x + 4 * k, y - 14 * k);
    g.lineTo(x + 4 * k, y - 4 * k);
    g.lineTo(x + 14 * k, y + 13 * k);
    g.lineTo(x - 14 * k, y + 13 * k);
    g.lineTo(x - 4 * k, y - 4 * k);
    g.closePath();
    g.fillStyle = '#f5f3ff';
    g.fill();
    box(g, x - 9 * k, y + 5 * k, 18 * k, 7 * k, 2, '#a855f7');
  } else {
    box(g, x - 13 * k, y - 11 * k, 26 * k, 24 * k, 2, '#94a3b8', ink, 1.5 * k);
    stroke(g, ink, 2 * k, x - 12 * k, y + 1 * k, x + 12 * k, y + 1 * k);
    stroke(g, ink, 2 * k, x - 3 * k, y - 5 * k, x + 3 * k, y - 5 * k);
  }
}

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'moonbase-nine', title: 'Moonbase Nine', colors: ['#1e2440', '#080a14', '#37406b'], names: S.names, rules: S.rules,
    create: (level) => ({ ...create(level), pick: 'mine', at: -1 }),
    head: (s) => S.day(Math.min(s.day, s.lv.days), s.lv.days),
    result: (s) => {
      const r = result(s);
      return r && { ...r, note: r.won ? S.won(s.day) : s.crew < 2 ? S.gone : S.late };
    },
    hots(s, api) {
      const out: Hot[] = s.cells.map((c, i): Hot => {
        const x = X0 + (i % N) * U;
        const y = Y0 + Math.floor(i / N) * U;
        return {
          id: `c${i}`, x, y, w: U, h: U,
          draw: (g) => {
            const mx = x + U / 2;
            const my = y + U / 2;
            if (c.kind) {
              g.save();
              if (!c.on && c.kind !== 'store') g.globalAlpha = 0.45;
              building(g, c.kind, mx, my, 1.15);
              g.restore();
              if (!c.on && c.kind !== 'store') fit(g, c.off ? '⏻' : S.idle, mx, y + U - 8, U - 6, 12, '#fca5a5', 'center', 800);
            }
            if (s.at === i) box(g, x + 2, y + 2, U - 4, U - 4, 6, 'rgba(0,0,0,0)', '#fde047', 3);
            if (s.target === i) {
              const r = 18 + Math.sin(api.time * 5) * 3;
              g.beginPath();
              g.arc(mx, my, r, 0, 7);
              g.lineWidth = 3;
              g.strokeStyle = '#ef4444';
              g.stroke();
              stroke(g, '#ef4444', 2, mx - 24, my, mx - 10, my);
              stroke(g, '#ef4444', 2, mx + 10, my, mx + 24, my);
            }
          },
          on: () => {
            if (c.kind) {
              s.at = s.at === i ? -1 : i;
              return;
            }
            s.at = -1;
            if (c.ground === BOULDER) return api.say(S.rock);
            if (s.built) return api.say(S.built);
            if (!build(s, i, s.pick)) return api.say(S.poor);
            api.play('good');
          },
        };
      });
      KINDS.forEach((kind, i) => {
        const x = 8 + i * 49.5;
        const ban = s.lv.ban.includes(kind);
        out.push({
          id: kind, x, y: 424, w: 46, h: 56,
          draw: (g) => {
            const on = s.pick === kind && s.at < 0;
            box(g, x, 424, 46, 56, 8, on ? '#4c5a96' : '#262d4d', on ? '#fde047' : 'rgba(255,255,255,0.2)', on ? 3 : 1);
            g.save();
            if (ban || s.ore < COST[kind]) g.globalAlpha = 0.35;
            building(g, kind, x + 23, 444, 0.85);
            fit(g, ban ? '–' : String(COST[kind]), x + 23, 470, 40, 14, '#fcd34d', 'center', 800);
            g.restore();
          },
          on: () => {
            if (ban) return api.say(S.ban);
            s.pick = kind;
            s.at = -1;
          },
        });
      });
      const at = s.cells[s.at];
      if (at?.kind) {
        out.push({ id: 'off', x: 10, y: 522, w: 166, h: 40, label: at.off ? S.on : S.off, on: () => void toggle(s, s.at) });
        out.push({ id: 'scrap', x: 184, y: 522, w: 166, h: 40, label: `${S.scrap} +${Math.floor(COST[at.kind] / 2)}`, on: () => {
          scrap(s, s.at);
          s.at = -1;
        } });
      }
      out.push({ id: 'next', x: 60, y: 572, w: 240, h: 50, label: S.next, fill: '#15803d', on: () => {
        nextDay(s);
        s.at = -1;
        const n = s.news;
        if (n.includes('hit')) api.say(S.hit);
        else if (n.includes('starve')) api.say(S.starve);
        else if (n.includes('crew')) api.say(S.came, 1.5);
        api.play(n.includes('hit') || n.includes('starve') ? 'bad' : n.length ? 'good' : 'move');
      } });
      return out;
    },
    draw(g, s) {
      const f = count(s);
      const flow = { crew: 0, ore: f.ore, food: f.food - Math.ceil(s.crew / 2), ice: f.ice, science: f.science };
      const col = { crew: '#fde68a', ore: '#fdba74', food: '#86efac', ice: '#a5f3fc', science: '#d8b4fe' };
      (['crew', 'ore', 'food', 'ice', 'science'] as const).forEach((k, i) => {
        const x = 8 + i * 69.5;
        const q = k === 'ice' ? undefined : s.lv.goals.find((o) => o.kind === k);
        box(g, x, 46, 66, 48, 7, 'rgba(0,0,0,0.35)', q ? (met(s, q) ? '#22c55e' : '#fde047') : undefined, 2);
        fit(g, k === 'ice' ? S.ice : S.goal[k], x + 33, 56, 60, 11, col[k]);
        fit(g, q ? `${s[k]} / ${q.n}` : String(s[k]), x + 33, 71, 60, 16, '#fff', 'center', 800);
        if (k !== 'crew') fit(g, `${flow[k] < 0 ? '−' : '+'}${Math.abs(flow[k])}`, x + 33, 86, 50, 11, flow[k] < 0 ? '#fca5a5' : '#cbd5e1');
        else fit(g, S.hands(s.crew, beds(s)), x + 33, 86, 60, 10, '#cbd5e1');
      });
      const dusty = s.lv.dust.includes(s.day);
      const soon = s.lv.dust.find((d) => d > s.day);
      fit(g, S.power(f.used, f.power), X0, 107, 130, 13, f.used >= f.power ? '#fca5a5' : '#fde68a', 'left');
      fit(g, dusty ? S.dust : soon && soon - s.day <= 3 ? S.dustSoon(soon - s.day) : '', X0 + N * U, 107, 140, 13, '#fdba74', 'right');
      box(g, X0 - 4, Y0 - 4, N * U + 8, N * U + 8, 8, '#4b5063');
      s.cells.forEach((c, i) => {
        const x = X0 + (i % N) * U;
        const y = Y0 + Math.floor(i / N) * U;
        box(g, x + 1, y + 1, U - 2, U - 2, 5, dusty ? '#8a7f74' : '#8e94a8');
        if (c.ground === ICE) for (const [a, b] of [[12, 14], [42, 11], [46, 43], [11, 45]] as const) {
          g.save();
          g.translate(x + a, y + b);
          g.rotate(Math.PI / 4);
          box(g, -5, -5, 10, 10, 1, '#a5f3fc', '#0e7490', 1);
          g.restore();
        } else if (c.ground === VEIN) for (const [a, b] of [[11, 12], [44, 13], [45, 44], [12, 43]] as const) disc(g, x + a, y + b, 5.5, '#ea7a2c', '#7c2d12', 1.5);
        else if (c.ground === RIDGE) {
          box(g, x + 4, y + 4, U - 8, U - 8, 5, '#f2dd8c');
          if (!c.kind) {
            disc(g, x + U / 2, y + U / 2, 7, '#f59e0b');
            for (let k = 0; k < 8; k++) stroke(g, '#f59e0b', 2, x + U / 2 + Math.cos(k * 0.785) * 10, y + U / 2 + Math.sin(k * 0.785) * 10, x + U / 2 + Math.cos(k * 0.785) * 14, y + U / 2 + Math.sin(k * 0.785) * 14);
          }
        } else if (c.ground === BOULDER) {
          disc(g, x + 22, y + 32, 15, '#5b6075', '#3f4356');
          disc(g, x + 38, y + 26, 11, '#6b7187', '#3f4356');
        }
      });
      const [name, text] = S.kinds[s.cells[s.at]?.kind ?? s.pick];
      fit(g, name!, W / 2, 492, 330, 15, '#fde68a', 'center', 800);
      fit(g, text!, W / 2, 510, 340, 13, '#cbd5e1');
      if (s.built && s.at < 0) fit(g, S.built, W / 2, 540, 330, 13, '#94a3b8');
    },
  };
});
