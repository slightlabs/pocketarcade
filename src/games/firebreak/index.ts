import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, type G, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { ASH, BARE, cost, create, DIRS, doomed, endTurn, HOUSE, N, result, ROCK, TREE, WATER, work, type Job, type State, type Wind } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  job: Job;
}
const U = 38;
const X0 = 9;
const Y0 = 96;
const GROUND = ['#8fae4e', '#7c9b45', '#b9a77c', '#2f86c5', '#8b8d94', '#a27a4c', '#4b4542'];

function arrow(g: G, x: number, y: number, w: Wind): void {
  if (!w.force) return;
  const [dx, dy] = DIRS[w.dir]!;
  for (let k = 0; k < w.force; k++) {
    const o = (k - (w.force - 1) / 2) * 9;
    const a = x + dy * o;
    const b = y + dx * o;
    stroke(g, '#fff', 3, a - dx * 12, b - dy * 12, a + dx * 12, b + dy * 12);
    stroke(g, '#fff', 3, a + dx * 5 - dy * 6, b + dy * 5 - dx * 6, a + dx * 12, b + dy * 12, a + dx * 5 + dy * 6, b + dy * 5 + dx * 6);
  }
}

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  return {
    id: 'firebreak', title: 'Firebreak', colors: ['#7c2d12', '#231009', '#8a3f1c'], names: S.names, rules: S.rules,
    create: (level) => ({ ...create(level), job: 'dig' }),
    head: (s) => S.head(s.land.filter((v, c) => v === HOUSE && !s.fire[c]).length, s.lv.may),
    result: (s) => {
      const r = result(s);
      return r && { won: r.won, stars: r.stars, note: r.won ? S.won(r.lost) : S.lost };
    },
    hots(s, api) {
      const next = new Set(doomed(s));
      const out: Hot[] = Array.from(s.land, (kind, c): Hot => {
        const x = X0 + (c % N) * U;
        const y = Y0 + Math.floor(c / N) * U;
        return {
          id: `c${c}`, x, y, w: U, h: U,
          draw: (g) => {
            const mx = x + U / 2;
            const my = y + U / 2;
            if (kind === TREE) {
              for (const [dx, dy, r] of [[-7, 3, 9], [7, 4, 9], [0, -6, 10]] as const) disc(g, mx + dx, my + dy, r, '#2f6b3a', '#1d4a27', 1);
            } else if (kind === HOUSE) {
              box(g, mx - 11, my - 3, 22, 15, 2, '#f1f5f9', '#334155', 1.5);
              g.beginPath();
              g.moveTo(mx - 15, my - 2);
              g.lineTo(mx, my - 15);
              g.lineTo(mx + 15, my - 2);
              g.closePath();
              g.fillStyle = '#b91c1c';
              g.fill();
              box(g, mx - 3, my + 3, 6, 9, 1, '#334155');
            } else if (kind === WATER) stroke(g, 'rgba(255,255,255,0.5)', 2, mx - 10, my, mx - 4, my - 4, mx + 2, my + 1, mx + 9, my - 3);
            else if (kind === ROCK) disc(g, mx, my + 2, 12, '#6b7280', '#4b5563');
            else if (kind === BARE) stroke(g, 'rgba(60,35,15,0.5)', 2, mx - 11, my - 6, mx + 11, my - 6, mx - 11, my + 5, mx + 11, my + 5);
            else if (kind === ASH) disc(g, mx, my, 3, '#1c1917');
            if (s.fire[c]) {
              const f = 1 + Math.sin(api.time * 9 + c) * 0.12;
              for (const [r, col] of [[15, '#dc2626'], [11, '#f97316'], [6, '#fde047']] as const) {
                g.beginPath();
                g.moveTo(mx, my - r * 1.15 * f);
                g.quadraticCurveTo(mx + r * 1.1, my + r * 0.1, mx, my + r * 0.85);
                g.quadraticCurveTo(mx - r * 1.1, my + r * 0.1, mx, my - r * 1.15 * f);
                g.fillStyle = col;
                g.fill();
              }
            } else if (next.has(c)) {
              box(g, x + 3, y + 3, U - 6, U - 6, 4, 'rgba(251,146,60,0.25)', '#fb923c', 3);
              fit(g, '!', mx + 11, my - 9, 10, 15, '#fff7ed', 'center', 900);
            }
          },
          on: () => {
            const n = cost(s, s.job, c);
            if (n === null) return api.say(s.job === 'dig' ? S.badDig : s.job === 'douse' ? S.badDouse : s.lv.plane ? S.wait(s.plane) : S.noPlane);
            if (!work(s, s.job, c)) return api.say(S.poor);
            api.play(s.job === 'dig' ? 'move' : 'good');
            if (s.job === 'plane') s.job = 'dig';
          },
        };
      });
      const plane = !s.lv.plane ? S.noPlane : s.plane ? S.wait(s.plane) : S.plane;
      ([['dig', `${S.dig} · 1–2`], ['douse', S.douse], ['plane', plane]] as const).forEach(([job, label], i) => out.push({ id: job, x: 10 + i * 114, y: 480, w: 110, h: 50, label, picked: s.job === job, off: job === 'plane' && (!s.lv.plane || s.plane > 0), on: () => (s.job = job) }));
      out.push({ id: 'end', x: 150, y: 544, w: 200, h: 56, label: S.end, fill: '#15803d', on: () => {
        const before = s.land.filter((v, c) => v === HOUSE && !s.fire[c]).length;
        endTurn(s);
        api.play(s.land.filter((v, c) => v === HOUSE && !s.fire[c]).length < before ? 'bad' : 'move');
      } });
      return out;
    },
    draw(g, s) {
      const w = (k: number) => s.winds[(s.turn + k) % s.winds.length]!;
      fit(g, S.now, 14, 68, 74, 13, '#fed7aa', 'left');
      if (w(0).force) arrow(g, 108, 68, w(0));
      else fit(g, S.calm, 108, 68, 50, 14);
      fit(g, S.next, 190, 68, 80, 13, '#fed7aa', 'left');
      if (w(1).force) arrow(g, 292, 68, w(1));
      else fit(g, S.calm, 292, 68, 50, 14);
      box(g, X0 - 3, Y0 - 3, U * N + 6, U * N + 6, 6, '#1a0d07');
      s.land.forEach((k, c) => box(g, X0 + (c % N) * U + 0.5, Y0 + Math.floor(c / N) * U + 0.5, U - 1, U - 1, 2, GROUND[k]!));
      fit(g, S.work(s.work), 16, 562, 124, 16, '#fde68a', 'left');
      for (let k = 0; k < s.lv.work; k++) disc(g, 22 + k * 18, 584, 6, k < s.work ? '#fde047' : 'rgba(255,255,255,0.15)');
    },
  };
});
