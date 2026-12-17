import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { assign, build, canDig, create, DIG, ENGINES, idle, nextDay, odds, starsFor, storm, TASKS, type Engine, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  sure: boolean;
}
/** Where the gate, wall and tower stand in the picture. */
const PARTS = [[128, 112, 74, 96], [20, 124, 104, 84], [206, 78, 84, 130]] as const;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const note = (s: State) => [...s.news.slice(0, 2).map((n) => S.news[n.kind](n.n ?? 0))].join(' ');
  return {
    id: 'siegecraft', title: 'Siegecraft', colors: ['#5b6b7c', '#231d18', '#5d4a38'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), sure: false }),
    head: (s) => S.day(s.day, s.lv.days + 1),
    result: (s) => (s.winner === null ? null : { won: s.winner, stars: starsFor(s), note: `${note(s)} ${S.left(s.men, s.lv.men)}` }),
    hots(s, api) {
      const out: Hot[] = PARTS.map(([x, y, w, h], i) => ({ id: `aim${i}`, x, y, w, h, draw: (g) => s.aim === i && box(g, x - 2, y - 2, w + 4, h + 4, 4, 'rgba(253,224,71,0.12)', '#fde047', 3), on: () => ((s.aim = i as 0 | 1 | 2), (s.sure = false)) }));
      TASKS.forEach((t, i) => {
        const y = 328 + i * 38;
        for (const by of [-1, 1] as const) out.push({ id: `${t}${by}`, x: by < 0 ? 176 : 302, y, w: 44, h: 34, label: by < 0 ? '−' : '+', off: t === 'dig' && !canDig(s), on: () => {
          if (assign(s, t, by)) api.play('move');
          else if (by > 0) api.say(t === 'dig' && !canDig(s) ? S.noDig : S.nobody);
        } });
      });
      (Object.keys(ENGINES) as Engine[]).forEach((e, i) => out.push({ id: e, x: 12 + i * 85, y: 504, w: 81, h: 56, off: s.built || s.wood < ENGINES[e], draw: (g, b) => {
        const no = s.built || s.wood < ENGINES[e] || (e === 'tower' && !!s.lv.moat);
        box(g, b.x, b.y, b.w, b.h, 9, no ? '#3a3029' : '#92400e', 'rgba(255,255,255,0.3)');
        fit(g, `${S.engines[e]}${s.engines[e] ? ` ×${s.engines[e]}` : ''}`, b.x + b.w / 2, b.y + 19, b.w - 8, 13.5, no ? '#a8a29e' : '#fff');
        fit(g, `${ENGINES[e]} 🪵`, b.x + b.w / 2, b.y + 40, b.w - 8, 13, no ? '#a8a29e' : '#fde68a');
      }, on: () => {
        if (build(s, e)) api.play('good');
        else api.say(e === 'tower' && s.lv.moat ? S.noTower : s.built ? S.built : S.poor);
      } }));
      const [us, them] = odds(s);
      out.push({ id: 'storm', x: 12, y: 570, w: 190, h: 52, label: S.storm(us, them), fill: us > them * 1.08 ? '#15803d' : us > them * 0.92 ? '#a16207' : '#991b1b', on: () => {
        if (us < them && !s.sure) {
          s.sure = true;
          return api.say(S.sure);
        }
        s.sure = false;
        storm(s);
        api.play('hit');
      } });
      out.push({ id: 'next', x: 210, y: 570, w: 138, h: 52, label: S.next, fill: '#1d4ed8', on: () => {
        s.sure = false;
        nextDay(s);
        api.play(s.news.some((n) => n.kind === 'sally' || n.kind === 'hungry') ? 'bad' : 'move');
      } });
      return out;
    },
    draw(g, s, api) {
      // Sky, hill and castle.
      box(g, 8, 46, 344, 178, 10, s.sky[0] ? '#64748b' : '#93c5fd');
      box(g, 8, 196, 344, 28, 6, '#4d7c3a');
      if (s.sky[0]) for (let k = 0; k < 24; k++) {
        const x = 16 + ((k * 61) % 324);
        const y = 52 + ((k * 37 + api.time * 160) % 140);
        stroke(g, 'rgba(226,232,240,0.7)', 1.5, x, y, x - 3, y + 10);
      }
      const L = s.lv.walls;
      PARTS.forEach(([x, y, w, h], i) => {
        const part = s.walls[i]! / L[i]!;
        const top = y + h * (1 - Math.max(0.25, part)) * 0.75;
        const col = ['#8b8378', '#a39b8e', '#978e81'][i]!;
        box(g, x, top, w, y + h - top, 2, col, '#4b443b', 2);
        if (part > 0.6) for (let k = 0; k < w; k += 18) box(g, x + k, top - 8, 11, 9, 1, col, '#4b443b', 1.5);
        else for (let k = 0; k < 6; k++) disc(g, x + 6 + ((k * 29) % (w - 10)), y + h - 2 + (k % 3) * 3, 4, '#6b6358');
        if (i === 0) {
          box(g, x + 17, y + h - 48, w - 34, 48, 10, part > 0.3 ? '#5b3a1e' : '#1c1917', '#2b1a0c', 2);
          if (part > 0.3) stroke(g, '#2b1a0c', 2, x + w / 2, y + h - 46, x + w / 2, y + h);
        }
        box(g, x + 4, y + h - 64 + (i === 0 ? -6 : 20), w - 8, 22, 5, 'rgba(0,0,0,0.6)');
        fit(g, `${S.sections[i]} ${Math.ceil(part * 100)}%`, x + w / 2, y + h - 52 + (i === 0 ? -6 : 20), w - 12, 13);
      });
      if (s.lv.moat) box(g, 14, 208, 284, 10, 5, '#0284c7');
      stroke(g, '#44403c', 3, 248, 78, 248, 54);
      box(g, 249, 54, 22, 12, 1, '#dc2626');
      s.sky.forEach((r, i) => fit(g, r ? '☂' : '☀', 310 + (i - 1) * 0, 72 + i * 26, 30, i ? 17 : 24, r ? '#1e3a8a' : '#b45309', 'center', 800));
      if (s.dug > 0) {
        box(g, 20, 212, 100, 8, 4, 'rgba(0,0,0,0.5)');
        box(g, 20, 212, (100 * s.dug) / DIG, 8, 4, '#fb923c');
      }
      fit(g, s.stores > 0 ? S.castle(s.garrison, Math.ceil(s.stores)) : S.starve(s.garrison), W / 2, 238, 336, 14.5, '#fecaca');
      const news = note(s) || (s.lv.moat ? S.moat : s.lv.rock ? S.rock : '');
      fit(g, news, W / 2, 258, 336, 13.5, '#fde68a');
      // The camp.
      ([[S.men, s.men], [S.food, Math.floor(s.food)], [S.wood, s.wood], [S.spirit, Math.round(s.spirit)]] as const).forEach(([name, n], i) => {
        const x = 12 + i * 85;
        const low = i === 1 ? s.food < s.men / 5 : i === 3 && s.spirit < 35;
        box(g, x, 272, 81, 44, 8, 'rgba(0,0,0,0.35)', low ? '#f87171' : undefined, 2);
        fit(g, name, x + 40, 284, 74, 12, '#d6d3d1');
        fit(g, String(n), x + 40, 303, 74, 18, low ? '#fca5a5' : '#fff', 'center', 800);
      });
      TASKS.forEach((t, i) => {
        const y = 345 + i * 38;
        fit(g, S.tasks[t], 16, y, 152, 15.5, t === 'dig' && !canDig(s) ? '#a8a29e' : '#fff', 'left');
        fit(g, String(s.work[t] * 10), 261, y, 70, 18, '#fde68a', 'center', 800);
      });
      fit(g, S.idle(idle(s) * 10 + (s.men % 10)), W / 2, 492, 330, 13, '#d6d3d1');
    },
  };
});
