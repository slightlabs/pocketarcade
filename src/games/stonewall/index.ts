import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { away, canWall, create, LEVELS, play, starsFor, steps, think, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  mode: 0 | 1 | 2;
  /** Crossing with a wall shown but not yet built. */
  plan: number;
  wait: number;
}

const X0 = 14;
const Y0 = 84;
const SIZE = W - 2 * X0;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const cell = (s: State) => SIZE / s.n;
  const wallRect = (s: State, at: number, kind: number): readonly [number, number, number, number] => {
    const u = cell(s);
    const m = s.n - 1;
    const x = X0 + ((at % m) + 1) * u;
    const y = Y0 + (Math.floor(at / m) + 1) * u;
    return kind === 1 ? [x - u + 3, y - 3.5, u * 2 - 6, 7] : [x - 3.5, y - u + 3, 7, u * 2 - 6];
  };
  return {
    id: 'stonewall', title: 'Stonewall', colors: ['#3f3a52', '#1c1826', '#57506f'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), mode: 0, plan: -1, wait: 0 }),
    head: (s) => (s.turn === 0 ? S.you : S.foe),
    result: (s) => (s.winner === null ? null : s.winner === 0 ? { won: true, stars: starsFor(s), note: S.note(away(s, 1)) } : { won: false, stars: 0, note: S.lost }),
    tick(s, dt, api) {
      if (s.turn !== 1 || s.winner !== null) return;
      s.wait += dt;
      if (s.wait < 0.45) return;
      s.wait = 0;
      const m = think(s, LEVELS[api.level]!.depth, s.lv.slip);
      play(s, m);
      api.play('wall' in m ? 'hit' : 'move');
      s.plan = -1;
    },
    hots(s, api) {
      const u = cell(s);
      const out: Hot[] = [];
      const mine = s.turn === 0 && s.winner === null;
      if (s.mode === 0) {
        const can = mine ? steps(s) : [];
        for (let c = 0; c < s.n * s.n; c++) out.push({
          id: `c${c}`, x: X0 + (c % s.n) * u, y: Y0 + Math.floor(c / s.n) * u, w: u, h: u,
          draw: (g, b) => can.includes(c) && disc(g, b.x + u / 2, b.y + u / 2, u * 0.16, '#7dd3fc'),
          on: () => {
            if (!mine) return;
            if (play(s, { to: c })) api.play('move');
            else if (c !== s.pos[0]) api.say(S.far);
          },
        });
      } else for (let at = 0; at < (s.n - 1) ** 2; at++) {
        const x = X0 + ((at % (s.n - 1)) + 1) * u;
        const y = Y0 + (Math.floor(at / (s.n - 1)) + 1) * u;
        out.push({
          id: `w${at}`, x: x - u / 2, y: y - u / 2, w: u, h: u,
          draw: (g) => disc(g, x, y, 2.5, s.walls[at] ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0.5)'),
          on: () => {
            if (!mine || !s.mode) return;
            if (!s.left[0]) api.say(S.none);
            else if (!canWall(s, s.mode, at)) {
              s.plan = -1;
              api.say(S.bad);
            } else if (s.plan !== at) s.plan = at;
            else {
              play(s, { wall: s.mode, at });
              s.plan = -1;
              if (!s.left[0]) s.mode = 0;
              api.play('hit');
            }
          },
        });
      }
      [S.step, S.flat, S.up].forEach((label, i) => out.push({ id: `mode${i}`, x: 14 + i * 112, y: 500, w: 108, h: 50, label, picked: s.mode === i, off: i > 0 && !s.left[0], on: () => ((s.mode = i as 0 | 1 | 2), (s.plan = -1)) }));
      return out;
    },
    draw(g, s) {
      const u = cell(s);
      box(g, X0 - 5, Y0 - 5, SIZE + 10, SIZE + 10, 8, '#15121d');
      for (let c = 0; c < s.n * s.n; c++) {
        const y = Math.floor(c / s.n);
        box(g, X0 + (c % s.n) * u + 2.5, Y0 + y * u + 2.5, u - 5, u - 5, 4, y === 0 ? '#24506b' : y === s.n - 1 ? '#6b2f34' : '#3b354c');
      }
      fit(g, S.way(away(s, 0), away(s, 1)), W / 2, 62, 330, 14, '#cbd5e1');
      fit(g, S.walls(s.left[0], s.left[1]), W / 2, 470, 330, 15, '#fde68a');
    },
    over(g, s) {
      const u = cell(s);
      s.walls.forEach((k, at) => k && box(g, ...wallRect(s, at, k), 2, '#e7c08a', '#7c5a2b', 1));
      if (s.plan >= 0 && s.mode) box(g, ...wallRect(s, s.plan, s.mode), 2, 'rgba(125,211,252,0.85)', '#fff', 1.5);
      ([['#38bdf8', '▲'], ['#f87171', '▼']] as const).forEach(([col, mark], i) => {
        const c = s.pos[i]!;
        const x = X0 + (c % s.n) * u + u / 2;
        const y = Y0 + Math.floor(c / s.n) * u + u / 2;
        disc(g, x, y, u * 0.33, col, '#fff', 2);
        fit(g, mark, x, y + 1, u, u * 0.3, '#0f172a');
      });
    },
  };
});
